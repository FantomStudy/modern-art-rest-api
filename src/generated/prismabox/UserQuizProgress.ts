import { t } from "elysia";
import { __nullable__ } from "./__nullable__";
import { __transformDate__ } from "./__transformDate__";

export const UserQuizProgressPlain = t.Object(
  {
    id: t.String(),
    profileId: t.String(),
    quizId: t.String(),
    currentQuestionIndex: t.Integer(),
    correctAnswers: t.Integer(),
    questionOrderIds: __nullable__(t.Any()),
    answeredQuestionIds: __nullable__(t.Any()),
    completedAt: __nullable__(t.Date()),
    createdAt: t.Date(),
    updatedAt: t.Date(),
  },
  { additionalProperties: false },
);

export const UserQuizProgressRelations = t.Object(
  {
    profile: t.Object(
      {
        id: t.String(),
        userId: t.String(),
        displayName: __nullable__(t.String()),
        avatarUrl: __nullable__(t.String()),
        createdAt: t.Date(),
        updatedAt: t.Date(),
      },
      { additionalProperties: false },
    ),
    quiz: t.Object(
      {
        id: t.String(),
        slug: t.String(),
        title: t.String(),
        description: __nullable__(t.String()),
        previewImageUrl: __nullable__(t.String()),
        type: t.Union([t.Literal("MULTIPLE_CHOICE"), t.Literal("YES_NO")], {
          additionalProperties: false,
        }),
        status: t.Union([t.Literal("DRAFT"), t.Literal("PUBLISHED"), t.Literal("ARCHIVED")], {
          additionalProperties: false,
        }),
        createdAt: t.Date(),
        updatedAt: t.Date(),
      },
      { additionalProperties: false },
    ),
  },
  { additionalProperties: false },
);

export const UserQuizProgressPlainInputCreate = t.Object(
  {
    currentQuestionIndex: t.Optional(t.Integer()),
    correctAnswers: t.Optional(t.Integer()),
    questionOrderIds: t.Optional(__nullable__(t.Any())),
    answeredQuestionIds: t.Optional(__nullable__(t.Any())),
    completedAt: t.Optional(__nullable__(t.Date())),
  },
  { additionalProperties: false },
);

export const UserQuizProgressPlainInputUpdate = t.Object(
  {
    currentQuestionIndex: t.Optional(t.Integer()),
    correctAnswers: t.Optional(t.Integer()),
    questionOrderIds: t.Optional(__nullable__(t.Any())),
    answeredQuestionIds: t.Optional(__nullable__(t.Any())),
    completedAt: t.Optional(__nullable__(t.Date())),
  },
  { additionalProperties: false },
);

export const UserQuizProgressRelationsInputCreate = t.Object(
  {
    profile: t.Object(
      {
        connect: t.Object(
          {
            id: t.String({ additionalProperties: false }),
          },
          { additionalProperties: false },
        ),
      },
      { additionalProperties: false },
    ),
    quiz: t.Object(
      {
        connect: t.Object(
          {
            id: t.String({ additionalProperties: false }),
          },
          { additionalProperties: false },
        ),
      },
      { additionalProperties: false },
    ),
  },
  { additionalProperties: false },
);

export const UserQuizProgressRelationsInputUpdate = t.Partial(
  t.Object(
    {
      profile: t.Object(
        {
          connect: t.Object(
            {
              id: t.String({ additionalProperties: false }),
            },
            { additionalProperties: false },
          ),
        },
        { additionalProperties: false },
      ),
      quiz: t.Object(
        {
          connect: t.Object(
            {
              id: t.String({ additionalProperties: false }),
            },
            { additionalProperties: false },
          ),
        },
        { additionalProperties: false },
      ),
    },
    { additionalProperties: false },
  ),
);

export const UserQuizProgressWhere = t.Partial(
  t.Recursive(
    (Self) =>
      t.Object(
        {
          AND: t.Union([Self, t.Array(Self, { additionalProperties: false })]),
          NOT: t.Union([Self, t.Array(Self, { additionalProperties: false })]),
          OR: t.Array(Self, { additionalProperties: false }),
          id: t.String(),
          profileId: t.String(),
          quizId: t.String(),
          currentQuestionIndex: t.Integer(),
          correctAnswers: t.Integer(),
          questionOrderIds: t.Any(),
          answeredQuestionIds: t.Any(),
          completedAt: t.Date(),
          createdAt: t.Date(),
          updatedAt: t.Date(),
        },
        { additionalProperties: false },
      ),
    { $id: "UserQuizProgress" },
  ),
);

export const UserQuizProgressWhereUnique = t.Recursive(
  (Self) =>
    t.Intersect(
      [
        t.Partial(
          t.Object(
            {
              id: t.String(),
              profileId_quizId: t.Object(
                { profileId: t.String(), quizId: t.String() },
                { additionalProperties: false },
              ),
            },
            { additionalProperties: false },
          ),
          { additionalProperties: false },
        ),
        t.Union(
          [
            t.Object({ id: t.String() }),
            t.Object({
              profileId_quizId: t.Object(
                { profileId: t.String(), quizId: t.String() },
                { additionalProperties: false },
              ),
            }),
          ],
          { additionalProperties: false },
        ),
        t.Partial(
          t.Object({
            AND: t.Union([Self, t.Array(Self, { additionalProperties: false })]),
            NOT: t.Union([Self, t.Array(Self, { additionalProperties: false })]),
            OR: t.Array(Self, { additionalProperties: false }),
          }),
          { additionalProperties: false },
        ),
        t.Partial(
          t.Object(
            {
              id: t.String(),
              profileId: t.String(),
              quizId: t.String(),
              currentQuestionIndex: t.Integer(),
              correctAnswers: t.Integer(),
              questionOrderIds: t.Any(),
              answeredQuestionIds: t.Any(),
              completedAt: t.Date(),
              createdAt: t.Date(),
              updatedAt: t.Date(),
            },
            { additionalProperties: false },
          ),
        ),
      ],
      { additionalProperties: false },
    ),
  { $id: "UserQuizProgress" },
);

export const UserQuizProgressSelect = t.Partial(
  t.Object(
    {
      id: t.Boolean(),
      profileId: t.Boolean(),
      quizId: t.Boolean(),
      currentQuestionIndex: t.Boolean(),
      correctAnswers: t.Boolean(),
      questionOrderIds: t.Boolean(),
      answeredQuestionIds: t.Boolean(),
      completedAt: t.Boolean(),
      createdAt: t.Boolean(),
      updatedAt: t.Boolean(),
      profile: t.Boolean(),
      quiz: t.Boolean(),
      _count: t.Boolean(),
    },
    { additionalProperties: false },
  ),
);

export const UserQuizProgressInclude = t.Partial(
  t.Object(
    { profile: t.Boolean(), quiz: t.Boolean(), _count: t.Boolean() },
    { additionalProperties: false },
  ),
);

export const UserQuizProgressOrderBy = t.Partial(
  t.Object(
    {
      id: t.Union([t.Literal("asc"), t.Literal("desc")], {
        additionalProperties: false,
      }),
      profileId: t.Union([t.Literal("asc"), t.Literal("desc")], {
        additionalProperties: false,
      }),
      quizId: t.Union([t.Literal("asc"), t.Literal("desc")], {
        additionalProperties: false,
      }),
      currentQuestionIndex: t.Union([t.Literal("asc"), t.Literal("desc")], {
        additionalProperties: false,
      }),
      correctAnswers: t.Union([t.Literal("asc"), t.Literal("desc")], {
        additionalProperties: false,
      }),
      questionOrderIds: t.Union([t.Literal("asc"), t.Literal("desc")], {
        additionalProperties: false,
      }),
      answeredQuestionIds: t.Union([t.Literal("asc"), t.Literal("desc")], {
        additionalProperties: false,
      }),
      completedAt: t.Union([t.Literal("asc"), t.Literal("desc")], {
        additionalProperties: false,
      }),
      createdAt: t.Union([t.Literal("asc"), t.Literal("desc")], {
        additionalProperties: false,
      }),
      updatedAt: t.Union([t.Literal("asc"), t.Literal("desc")], {
        additionalProperties: false,
      }),
    },
    { additionalProperties: false },
  ),
);

export const UserQuizProgress = t.Composite([UserQuizProgressPlain, UserQuizProgressRelations], {
  additionalProperties: false,
});

export const UserQuizProgressInputCreate = t.Composite(
  [UserQuizProgressPlainInputCreate, UserQuizProgressRelationsInputCreate],
  { additionalProperties: false },
);

export const UserQuizProgressInputUpdate = t.Composite(
  [UserQuizProgressPlainInputUpdate, UserQuizProgressRelationsInputUpdate],
  { additionalProperties: false },
);
