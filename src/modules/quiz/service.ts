import { status } from "elysia";
import { prisma } from "@/lib/db";
import { ERROR_CODES } from "@/lib/http";
import { ProfileService } from "../profile/service";
import { toQuizDetail, toQuizProgress, toQuizSummary } from "./mapper";
import type { QuizAnswerResult } from "./model";
import { shuffle, toStringArray } from "./utils";

const publishedQuizInclude = {
  questions: {
    include: {
      answers: {
        orderBy: { orderIndex: "asc" as const },
      },
    },
  },
  imagePool: {
    orderBy: { sortOrder: "asc" as const },
  },
} as const;

type QuizProgressRecord = {
  questionOrderIds: unknown;
  answeredQuestionIds: unknown;
};

const getProfileOrFail = (userId: string) => ProfileService.getProfile(userId);

const getPublishedQuizOrFail = async (
  quizId: string,
  client: Pick<typeof prisma, "quiz"> = prisma,
) => {
  const quiz = await client.quiz.findFirst({
    where: {
      id: quizId,
      status: "PUBLISHED",
    },
    include: publishedQuizInclude,
  });

  if (!quiz) {
    throw status(404, {
      code: ERROR_CODES.QUIZ_NOT_FOUND,
      message: "Quiz was not found.",
    });
  }

  return quiz;
};

const resolveQuestionFlow = (questionIds: string[], progress: QuizProgressRecord | null) => {
  const savedOrder = toStringArray(progress?.questionOrderIds).filter((id) =>
    questionIds.includes(id),
  );
  const missingQuestionIds = questionIds.filter((id) => !savedOrder.includes(id));
  const questionOrderIds =
    savedOrder.length === questionIds.length
      ? savedOrder
      : [...savedOrder, ...shuffle(missingQuestionIds)];

  return {
    questionOrderIds,
    answeredQuestionIds: toStringArray(progress?.answeredQuestionIds),
    orderChanged: savedOrder.join(",") !== questionOrderIds.join(","),
  };
};

const getQuestionOrFail = <TQuestion extends { id: string }>(
  questions: TQuestion[],
  questionId: string,
) => {
  const question = questions.find((entry) => entry.id === questionId);

  if (!question) {
    throw status(404, {
      code: ERROR_CODES.QUIZ_QUESTION_NOT_FOUND,
      message: "Question was not found in the selected quiz.",
    });
  }

  return question;
};

const getAnswerPairOrFail = <
  TAnswer extends {
    id: string;
    isCorrect: boolean;
  },
>(
  answers: TAnswer[],
  answerId: string,
) => {
  const selectedAnswer = answers.find((answer) => answer.id === answerId);
  const correctAnswer = answers.find((answer) => answer.isCorrect);

  if (!selectedAnswer || !correctAnswer) {
    throw status(404, {
      code: ERROR_CODES.QUIZ_ANSWER_NOT_FOUND,
      message: "Answer was not found for the selected question.",
    });
  }

  return { selectedAnswer, correctAnswer };
};

export abstract class QuizService {
  static async getQuizzes(userId: string) {
    const profile = await getProfileOrFail(userId);

    const [quizzes, progressList] = await Promise.all([
      prisma.quiz.findMany({
        where: {
          status: "PUBLISHED",
        },
        include: {
          imagePool: {
            orderBy: { sortOrder: "asc" },
          },
          questions: {
            select: { id: true },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.userQuizProgress.findMany({
        where: { profileId: profile.id },
      }),
    ]);

    const progressByQuizId = new Map(progressList.map((progress) => [progress.quizId, progress]));

    return quizzes.map((quiz) => {
      const progress = progressByQuizId.get(quiz.id) ?? null;
      const questionIds = quiz.questions.map((question) => question.id);
      const { questionOrderIds } = resolveQuestionFlow(questionIds, progress);

      return toQuizSummary(quiz, questionIds.length, progress, questionOrderIds);
    });
  }

  static async getQuiz(userId: string, quizId: string) {
    const profile = await getProfileOrFail(userId);
    const quiz = await getPublishedQuizOrFail(quizId);

    const progress = await prisma.userQuizProgress.findUnique({
      where: {
        profileId_quizId: {
          profileId: profile.id,
          quizId,
        },
      },
    });

    const questionIds = quiz.questions.map((question) => question.id);
    const { questionOrderIds, orderChanged } = resolveQuestionFlow(questionIds, progress);

    if (progress && orderChanged) {
      await prisma.userQuizProgress.update({
        where: {
          profileId_quizId: {
            profileId: profile.id,
            quizId,
          },
        },
        data: {
          questionOrderIds,
        },
      });
    }

    const questionsById = new Map(quiz.questions.map((question) => [question.id, question]));
    const orderedQuestions = questionOrderIds.flatMap((questionId) => {
      const question = questionsById.get(questionId);
      return question ? [question] : [];
    });

    return toQuizDetail(quiz, orderedQuestions, progress, questionOrderIds);
  }

  static async submitAnswer(
    userId: string,
    quizId: string,
    questionId: string,
    answerId: string,
  ): Promise<QuizAnswerResult> {
    const profile = await getProfileOrFail(userId);

    return prisma.$transaction(async (tx) => {
      const quiz = await getPublishedQuizOrFail(quizId, tx);
      const question = getQuestionOrFail(quiz.questions, questionId);
      const { selectedAnswer, correctAnswer } = getAnswerPairOrFail(question.answers, answerId);

      const progress = await tx.userQuizProgress.upsert({
        where: {
          profileId_quizId: {
            profileId: profile.id,
            quizId: quiz.id,
          },
        },
        create: {
          profileId: profile.id,
          quizId: quiz.id,
          questionOrderIds: shuffle(quiz.questions.map((entry) => entry.id)),
        },
        update: {},
      });

      const questionIds = quiz.questions.map((entry) => entry.id);
      const { questionOrderIds, answeredQuestionIds } = resolveQuestionFlow(questionIds, progress);

      if (answeredQuestionIds.includes(question.id)) {
        throw status(409, {
          code: ERROR_CODES.QUIZ_QUESTION_ALREADY_ANSWERED,
          message: "This question has already been answered.",
        });
      }

      const isCorrect = selectedAnswer.id === correctAnswer.id;
      const nextAnsweredQuestionIds = [...answeredQuestionIds, question.id];
      const nextQuestionIndex = nextAnsweredQuestionIds.length;

      const updatedProgress = await tx.userQuizProgress.update({
        where: {
          profileId_quizId: {
            profileId: profile.id,
            quizId: quiz.id,
          },
        },
        data: {
          currentQuestionIndex: nextQuestionIndex,
          correctAnswers: progress.correctAnswers + Number(isCorrect),
          questionOrderIds,
          answeredQuestionIds: nextAnsweredQuestionIds,
          completedAt: nextQuestionIndex >= questionIds.length ? new Date() : progress.completedAt,
        },
      });

      return {
        isCorrect,
        correctAnswerId: correctAnswer.id,
        fact: question.fact,
        nextQuestionIndex: updatedProgress.currentQuestionIndex,
        answeredQuestionIds: toStringArray(updatedProgress.answeredQuestionIds),
        progress: toQuizProgress(updatedProgress, questionOrderIds)!,
      };
    });
  }
}
