import { t } from "elysia";

import { __transformDate__ } from "./__transformDate__";

import { __nullable__ } from "./__nullable__";

export const UserProgressPlain = t.Object(
  {
    id: t.String(),
    profileId: t.String(),
    xp: t.Integer(),
    createdAt: t.Date(),
    updatedAt: t.Date(),
  },
  { additionalProperties: false },
);

export const UserProgressRelations = t.Object(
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
  },
  { additionalProperties: false },
);

export const UserProgressPlainInputCreate = t.Object(
  { xp: t.Optional(t.Integer()) },
  { additionalProperties: false },
);

export const UserProgressPlainInputUpdate = t.Object(
  { xp: t.Optional(t.Integer()) },
  { additionalProperties: false },
);

export const UserProgressRelationsInputCreate = t.Object(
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
  },
  { additionalProperties: false },
);

export const UserProgressRelationsInputUpdate = t.Partial(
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
    },
    { additionalProperties: false },
  ),
);

export const UserProgressWhere = t.Partial(
  t.Recursive(
    (Self) =>
      t.Object(
        {
          AND: t.Union([Self, t.Array(Self, { additionalProperties: false })]),
          NOT: t.Union([Self, t.Array(Self, { additionalProperties: false })]),
          OR: t.Array(Self, { additionalProperties: false }),
          id: t.String(),
          profileId: t.String(),
          xp: t.Integer(),
          createdAt: t.Date(),
          updatedAt: t.Date(),
        },
        { additionalProperties: false },
      ),
    { $id: "UserProgress" },
  ),
);

export const UserProgressWhereUnique = t.Recursive(
  (Self) =>
    t.Intersect(
      [
        t.Partial(
          t.Object(
            { id: t.String(), profileId: t.String() },
            { additionalProperties: false },
          ),
          { additionalProperties: false },
        ),
        t.Union(
          [t.Object({ id: t.String() }), t.Object({ profileId: t.String() })],
          { additionalProperties: false },
        ),
        t.Partial(
          t.Object({
            AND: t.Union([
              Self,
              t.Array(Self, { additionalProperties: false }),
            ]),
            NOT: t.Union([
              Self,
              t.Array(Self, { additionalProperties: false }),
            ]),
            OR: t.Array(Self, { additionalProperties: false }),
          }),
          { additionalProperties: false },
        ),
        t.Partial(
          t.Object(
            {
              id: t.String(),
              profileId: t.String(),
              xp: t.Integer(),
              createdAt: t.Date(),
              updatedAt: t.Date(),
            },
            { additionalProperties: false },
          ),
        ),
      ],
      { additionalProperties: false },
    ),
  { $id: "UserProgress" },
);

export const UserProgressSelect = t.Partial(
  t.Object(
    {
      id: t.Boolean(),
      profileId: t.Boolean(),
      xp: t.Boolean(),
      createdAt: t.Boolean(),
      updatedAt: t.Boolean(),
      profile: t.Boolean(),
      _count: t.Boolean(),
    },
    { additionalProperties: false },
  ),
);

export const UserProgressInclude = t.Partial(
  t.Object(
    { profile: t.Boolean(), _count: t.Boolean() },
    { additionalProperties: false },
  ),
);

export const UserProgressOrderBy = t.Partial(
  t.Object(
    {
      id: t.Union([t.Literal("asc"), t.Literal("desc")], {
        additionalProperties: false,
      }),
      profileId: t.Union([t.Literal("asc"), t.Literal("desc")], {
        additionalProperties: false,
      }),
      xp: t.Union([t.Literal("asc"), t.Literal("desc")], {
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

export const UserProgress = t.Composite(
  [UserProgressPlain, UserProgressRelations],
  { additionalProperties: false },
);

export const UserProgressInputCreate = t.Composite(
  [UserProgressPlainInputCreate, UserProgressRelationsInputCreate],
  { additionalProperties: false },
);

export const UserProgressInputUpdate = t.Composite(
  [UserProgressPlainInputUpdate, UserProgressRelationsInputUpdate],
  { additionalProperties: false },
);
