# Проектирование: результаты викторин, опыт и достижения

## Цель

Поддержать завершение викторины как доменное событие, после которого backend:

- сохраняет итог попытки;
- начисляет опыт;
- обновляет агрегированный прогресс пользователя;
- выдает достижения один раз;
- возвращает Unity-клиенту готовый результат прохождения вместе с наградами.

Документ опирается на текущий стек `Elysia + Bun + Prisma v7 + PostgreSQL` и на уже существующие сущности `Profile`, `UserProgress`, `UserQuizProgress`, `Achievement`, `UserAchievement`.

## Что уже есть

Сейчас модуль `quiz` умеет:

- отдавать список и детали викторин;
- вести пошаговый прогресс пользователя в `UserQuizProgress`;
- принимать ответ на один вопрос;
- завершать прогресс по факту ответа на последний вопрос через `completedAt`.

Сейчас не хватает:

- отдельной сущности результата попытки;
- истории начислений XP;
- единой точки выдачи наград;
- явного API результата викторины;
- связки завершения квиза с достижениями.

## Основная идея

Разделить систему на 3 слоя:

1. `quiz` отвечает за игровой процесс и формирование результата попытки.
2. `progress` отвечает за XP, уровень, историю событий прогресса.
3. `rewards` отвечает за вычисление и выдачу наград по доменным событиям.

Ключевое правило: модуль викторин не должен сам вручную начислять XP в нескольких местах. Он должен завершать попытку и передавать это в единый `RewardService`.

## Предлагаемая модель данных

### 1. Дополнить `UserProgress`

Сейчас в `UserProgress` есть только `xp`. Для удобного и дешевого чтения профиля лучше хранить агрегаты:

- `xp Int`
- `level Int @default(1)`
- `totalQuizCompletions Int @default(0)`
- `totalQuizCorrectAnswers Int @default(0)`
- `lastRewardedAt DateTime?`

`level` можно и вычислять на лету, но для Unity-клиента и частых чтений удобнее держать денормализованным полем, которое обновляет progress-service.

### 2. Добавить `QuizAttempt`

Нужна отдельная сущность результата прохождения, потому что `UserQuizProgress` хранит скорее текущее состояние сессии, а не завершенную попытку.

```prisma
model QuizAttempt {
  id               String   @id @default(cuid())
  profileId        String
  quizId           String
  userQuizProgressId String?
  status           QuizAttemptStatus @default(IN_PROGRESS)
  score            Int      @default(0)
  totalQuestions   Int
  correctAnswers   Int      @default(0)
  wrongAnswers     Int      @default(0)
  accuracyPercent  Int      @default(0)
  startedAt        DateTime @default(now())
  finishedAt       DateTime?
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  profile          Profile  @relation(fields: [profileId], references: [id], onDelete: Cascade)
  quiz             Quiz     @relation(fields: [quizId], references: [id], onDelete: Cascade)
  answers          QuizAttemptAnswer[]

  @@index([profileId, quizId])
  @@index([profileId, finishedAt])
  @@map("quiz_attempt")
}
```

```prisma
enum QuizAttemptStatus {
  IN_PROGRESS
  COMPLETED
  ABANDONED
}
```

### 3. Добавить `QuizAttemptAnswer`

Нужна для истории ответов, аналитики и прозрачной выдачи результата.

```prisma
model QuizAttemptAnswer {
  id             String   @id @default(cuid())
  attemptId      String
  questionId     String
  selectedAnswerId String
  isCorrect      Boolean
  answeredAt     DateTime @default(now())

  attempt        QuizAttempt @relation(fields: [attemptId], references: [id], onDelete: Cascade)

  @@unique([attemptId, questionId])
  @@index([attemptId])
  @@map("quiz_attempt_answer")
}
```

### 4. Добавить `ProgressEvent`

Это журнал всех начислений и изменений прогресса. Он решает идемпотентность и позволяет объяснить, откуда взялся XP.

```prisma
model ProgressEvent {
  id             String   @id @default(cuid())
  profileId       String
  sourceType      ProgressEventSourceType
  sourceId        String
  eventType       ProgressEventType
  xpDelta         Int      @default(0)
  payload         Json?
  idempotencyKey  String   @unique
  createdAt       DateTime @default(now())

  profile         Profile  @relation(fields: [profileId], references: [id], onDelete: Cascade)

  @@index([profileId, createdAt])
  @@index([sourceType, sourceId])
  @@map("progress_event")
}
```

```prisma
enum ProgressEventSourceType {
  QUIZ_ATTEMPT
  EXHIBIT_VIEW
  DAILY_LOGIN
  ARTWORK_CREATED
}
```

```prisma
enum ProgressEventType {
  QUIZ_COMPLETED
  QUIZ_PERFECT_SCORE
  QUIZ_FIRST_COMPLETION
  ACHIEVEMENT_UNLOCKED
}
```

### 5. Расширить `Achievement`

Сейчас `Achievement` уже существует, но ему не хватает машинно-читаемого правила выдачи. Минимально:

- `category String?` или enum
- `rarity String?`
- `ruleType AchievementRuleType`
- `ruleConfig Json`
- `xpReward Int @default(0)`

Пример:

```prisma
enum AchievementRuleType {
  QUIZ_COMPLETIONS
  QUIZ_PERFECT_SCORE
  QUIZ_CORRECT_ANSWERS
  QUIZ_SINGLE_COMPLETION
}
```

`ruleConfig` даст гибкость без лишних миграций, например:

```json
{ "quizId": "mart-main-quiz", "minCorrectAnswers": 10 }
```

## Почему не стоит перегружать `UserQuizProgress`

`UserQuizProgress` уже хорошо подходит для состояния текущего прохождения:

- порядок вопросов;
- отвеченные вопросы;
- число верных ответов;
- момент завершения.

Но его неудобно использовать как историю результатов, потому что:

- одна запись на пользователя и квиз;
- повторное прохождение затрет старый итог;
- невозможно хранить несколько попыток;
- трудно строить достижения по серии прохождений.

Поэтому:

- `UserQuizProgress` оставляем для resume/re-entry;
- `QuizAttempt` используем как завершенный результат;
- `ProgressEvent` используем как журнал начислений.

## Предлагаемая структура модулей

### `src/modules/quiz`

Оставить в модуле:

- получение викторин;
- получение деталей;
- пошаговые ответы;
- завершение попытки;
- отдачу результата.

Добавить:

- `result.mapper.ts`
- `attempt.service.ts` или расширение текущего `service.ts`

### `src/modules/progress`

Новый модуль:

- `model.ts`
- `service.ts`
- `level.ts`
- `index.ts`

Ответственность:

- читать агрегированный прогресс;
- рассчитывать уровень по XP;
- сохранять `ProgressEvent`;
- обновлять `UserProgress`.

### `src/modules/rewards`

Новый модуль или `src/lib/rewards`, если пока без endpoint-ов.

Рекомендуемый состав:

- `reward.service.ts`
- `achievement.service.ts`
- `rules/quiz.ts`

Ответственность:

- принять доменное событие;
- определить XP награду;
- проверить достижения;
- создать `ProgressEvent`;
- обновить `UserProgress`;
- вернуть итоговый набор наград.

## Предлагаемый flow завершения квиза

### Текущий flow

Сейчас `POST /quizzes/:quizId/questions/:questionId/answer` обновляет `UserQuizProgress` и на последнем вопросе просто ставит `completedAt`.

### Целевой flow

Когда пользователь отвечает на последний вопрос:

1. `QuizService.submitAnswer(...)` понимает, что квиз завершен.
2. Внутри одной транзакции обновляется `UserQuizProgress`.
3. Создается или завершается `QuizAttempt`.
4. Вызывается `RewardService.grantQuizCompletionRewards(...)`.
5. `RewardService`:
   - создает `ProgressEvent` с уникальным `idempotencyKey`;
   - начисляет базовый XP;
   - при необходимости начисляет бонусный XP;
   - проверяет подходящие достижения;
   - создает новые `UserAchievement`, если они еще не выданы;
   - обновляет `UserProgress`.
6. API возвращает не только факт правильности последнего ответа, но и `completionResult`.

## Идемпотентность

Это критично для мобильного клиента и повторных запросов.

Для начисления наград нужен `idempotencyKey`, например:

- `quiz-completion:{profileId}:{attemptId}`
- `achievement-unlock:{profileId}:{achievementCode}`

Тогда повторный `submit` или повторная доставка события не задублируют XP и достижения.

## Как считать XP

Рекомендую не зашивать сложную формулу в роуты. Вынести в helper:

- `src/modules/progress/level.ts`
- `src/modules/rewards/rules/quiz.ts`

Пример базовой схемы:

- завершение квиза: `+50 XP`
- за каждый правильный ответ: `+10 XP`
- за 100% точность: `+25 XP`
- за первое прохождение конкретного квиза: `+20 XP`

Формула:

```ts
xp = baseCompletionXp + correctAnswers * correctAnswerXp + perfectBonusXp + firstCompletionBonusXp;
```

Такой расчет хорошо читается и легко балансируется.

## Как считать уровень

Рекомендую централизованный helper:

```ts
export const getLevelByXp = (xp: number) => { ... }
export const getLevelProgress = (xp: number) => { ... }
```

Можно начать с простой линейно-квадратичной кривой:

- `level 1`: `0 XP`
- `level 2`: `100 XP`
- `level 3`: `250 XP`
- `level 4`: `450 XP`

Возвращать стоит:

- `level`
- `currentLevelXp`
- `nextLevelXp`
- `xpIntoLevel`
- `xpToNextLevel`

## Предлагаемые DTO ответа результата

### Новый итоговый объект награды

```ts
const RewardSummary = t.Object({
  gainedXp: t.Integer(),
  totalXp: t.Integer(),
  previousLevel: t.Integer(),
  currentLevel: t.Integer(),
  leveledUp: t.Boolean(),
  unlockedAchievements: t.Array(
    t.Object({
      id: t.String(),
      code: t.String(),
      name: t.String(),
      description: t.Nullable(t.String()),
      iconUrl: t.Nullable(t.String()),
    }),
  ),
});
```

### Новый итог результата квиза

```ts
const QuizCompletionResult = t.Object({
  attemptId: t.String(),
  quizId: t.String(),
  score: t.Integer(),
  totalQuestions: t.Integer(),
  correctAnswers: t.Integer(),
  wrongAnswers: t.Integer(),
  accuracyPercent: t.Integer(),
  completedAt: t.String({ format: "date-time" }),
  rewards: RewardSummary,
});
```

### Расширение текущего `QuizAnswerResult`

Вместо отдельного второго запроса можно вернуть:

```ts
const QuizAnswerResult = t.Object({
  isCorrect: t.Boolean(),
  correctAnswerId: t.String(),
  fact: t.String(),
  nextQuestionIndex: t.Integer(),
  answeredQuestionIds: t.Array(t.String()),
  progress: QuizProgress,
  completionResult: t.Nullable(QuizCompletionResult),
});
```

Тогда:

- на промежуточных вопросах `completionResult = null`;
- на последнем вопросе клиент сразу получает экран результата с наградами.

## Какие endpoint-ы стоит добавить

### В `quiz`

- `GET /quizzes/:id/results/:attemptId`
- опционально `GET /quizzes/:id/attempts/latest`

### В `progress`

- `GET /progress`
- `GET /progress/history`
- `GET /achievements`

`GET /progress` должен отдавать уже агрегированный ответ для профиля, а не заставлять клиент отдельно пересчитывать уровень.

## Предлагаемый интерфейс сервисов

### `RewardService`

```ts
type GrantQuizCompletionRewardsInput = {
  tx: Prisma.TransactionClient
  profileId: string
  quizId: string
  attemptId: string
  totalQuestions: number
  correctAnswers: number
}

type RewardGrantResult = {
  gainedXp: number
  totalXp: number
  previousLevel: number
  currentLevel: number
  leveledUp: boolean
  unlockedAchievements: Array<...>
}
```

Метод:

```ts
RewardService.grantQuizCompletionRewards(input);
```

### `ProgressService`

```ts
ProgressService.applyEvent(...)
ProgressService.getProgress(profileId)
ProgressService.getHistory(profileId)
```

### `AchievementService`

```ts
AchievementService.evaluateQuizAchievements(...)
AchievementService.unlockAchievements(...)
```

## Рекомендуемый сценарий внедрения в текущий код

### Шаг 1. Не ломая текущий API

- добавить `QuizAttempt` и `QuizAttemptAnswer`;
- начать создавать попытку в фоне текущего flow;
- вернуть `completionResult` только на последнем ответе.

### Шаг 2. Вынести XP в отдельный сервис

- добавить `ProgressEvent`;
- убрать прямую логику начисления XP из `quiz`;
- считать XP только через `RewardService`.

### Шаг 3. Подключить достижения

- расширить `Achievement` правилами;
- завести сиды для базовых ачивок;
- реализовать one-time unlock через уникальные индексы и `idempotencyKey`.

## Минимальный набор достижений для старта

- `QUIZ_FIRST_COMPLETION` - первое завершение любой викторины
- `QUIZ_PERFECT_SCORE` - 100% в любой викторине
- `QUIZ_MASTER_MAIN` - 100% в конкретной основной викторине
- `QUIZ_COMPLETIONS_5` - завершить 5 викторин
- `QUIZ_CORRECT_ANSWERS_25` - дать 25 правильных ответов суммарно

## Что стоит поправить в текущем `quiz` модуле

### 1. Не только пошаговый прогресс, но и результат

Сейчас `UserQuizProgress` завершает прохождение, но не формирует сущность результата. Это стоит исправить первым делом.

### 2. Единая точка завершения

Сейчас завершение логически размазано внутри `submitAnswer`. Лучше выделить helper:

```ts
finalizeQuizAttempt(...)
```

Он должен:

- собрать итог;
- сохранить попытку;
- вызвать reward pipeline;
- сформировать `completionResult`.

### 3. Подготовить повторное прохождение

Если проект допускает повторное прохождение одного квиза, лучше не затирать историю, а:

- закрывать старую попытку;
- создавать новую;
- при необходимости сбрасывать `UserQuizProgress` в новый session state.

## Рекомендация по размещению кода

Если нужен быстрый и чистый старт, я бы сделал так:

- `src/modules/quiz/service.ts` - orchestration квиза
- `src/modules/quiz/result.mapper.ts` - DTO результата
- `src/modules/progress/service.ts` - агрегированный прогресс и журнал событий
- `src/modules/progress/level.ts` - helper уровней
- `src/modules/rewards/reward.service.ts` - оркестрация наград
- `src/modules/rewards/achievement.service.ts` - правила и выдача достижений
- `src/modules/rewards/rules/quiz.ts` - XP и achievement rules для квизов

Так модуль викторин остается предметным, а вся логика наград не расползается по проекту.

## Порядок реализации

1. Добавить `QuizAttempt`, `QuizAttemptAnswer`, `ProgressEvent`.
2. Расширить `UserProgress` агрегатами уровня и статистики.
3. Расширить `Achievement` полями правил выдачи.
4. Добавить `RewardService` и `ProgressService`.
5. Дополнить `QuizAnswerResult` полем `completionResult`.
6. Добавить `GET /progress`, `GET /achievements`, `GET /quizzes/:id/results/:attemptId`.
7. Покрыть unit-тестами расчет XP, уровней, идемпотентность выдачи.

## Итоговая рекомендация

Да, здесь действительно стоит делать отдельные сервисы/хелперы для выдачи наград, а не встраивать XP и ачивки прямо в `quiz` роуты. Лучший путь для текущего проекта:

- оставить `quiz` модулю игровой flow;
- добавить отдельный reward pipeline;
- ввести отдельную сущность результата попытки;
- возвращать награды сразу в результате завершения викторины.

Так решение останется расширяемым для других источников XP: просмотров экспонатов, AR-активностей, рисунков и ежедневных действий.
