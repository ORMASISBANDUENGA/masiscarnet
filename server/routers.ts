import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import { debts, ledgerEntries, users } from "../drizzle/schema";
import { TRPCError } from "@trpc/server";

const amountSchema = z
  .number()
  .finite()
  .positive()
  .max(10_000_000)
  .transform(value => Math.round(value * 100));
const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(value => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return (
      Number.isFinite(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value
    );
  }, "La date saisie n’existe pas dans le calendrier.");
const labelSchema = z.string().trim().min(1).max(160);
const creditorSchema = z.string().trim().min(1).max(160);

function localDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}
function reminderWindowEnd(date = new Date()) {
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  end.setDate(end.getDate() + 7);
  return localDate(end);
}
function assertNotFuture(date: string) {
  if (date > localDate())
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "La date d’une opération ne peut pas être dans le futur.",
    });
}
function requireDb(db: Awaited<ReturnType<typeof getDb>>) {
  if (!db)
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "La base de données est momentanément indisponible.",
    });
  return db;
}
function budgetState(
  entries: Array<{ kind: string; amountCents: number; entryDate: string }>,
  now = new Date()
) {
  const key = monthKey(now);
  const month = entries.filter(entry => entry.entryDate.slice(0, 7) === key);
  const incomeCents = month
    .filter(entry => entry.kind === "income")
    .reduce((sum, entry) => sum + entry.amountCents, 0);
  const spentCents = month
    .filter(entry => entry.kind !== "income")
    .reduce((sum, entry) => sum + entry.amountCents, 0);
  const capCents = Math.floor(incomeCents * 0.7);
  const isMonthEnd =
    now.getDate() ===
    new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return {
    incomeCents,
    spentCents,
    capCents,
    spendableCents: isMonthEnd
      ? Math.max(0, incomeCents - spentCents)
      : Math.max(0, capCents - spentCents),
    protectedCents: isMonthEnd ? 0 : Math.max(0, incomeCents - capCents),
    isMonthEnd,
    monthKey: key,
  };
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  finance: router({
    dashboard: protectedProcedure.query(async ({ ctx }) => {
      const db = requireDb(await getDb());
      const entries = await db
        .select()
        .from(ledgerEntries)
        .where(eq(ledgerEntries.userId, ctx.user.id))
        .orderBy(desc(ledgerEntries.entryDate), desc(ledgerEntries.id));
      const debtRows = await db
        .select()
        .from(debts)
        .where(eq(debts.userId, ctx.user.id))
        .orderBy(desc(debts.dueDate));
      const paidByDebt = new Map<number, number>();
      for (const entry of entries)
        if (entry.kind === "debt_payment" && entry.debtId !== null)
          paidByDebt.set(
            entry.debtId,
            (paidByDebt.get(entry.debtId) ?? 0) + entry.amountCents
          );
      const debtList = debtRows.map(debt => ({
        ...debt,
        remainingCents: Math.max(
          0,
          debt.originalCents - (paidByDebt.get(debt.id) ?? 0)
        ),
      }));
      const budget = budgetState(entries);
      const totalIncomeCents = entries
        .filter(e => e.kind === "income")
        .reduce((sum, e) => sum + e.amountCents, 0);
      const totalOutflowCents = entries
        .filter(e => e.kind !== "income")
        .reduce((sum, e) => sum + e.amountCents, 0);
      const cashCents = totalIncomeCents - totalOutflowCents;
      const today = localDate();
      const inSevenDays = reminderWindowEnd();
      const reminders = debtList
        .filter(d => d.remainingCents > 0 && d.dueDate <= inSevenDays)
        .map(d => ({
          ...d,
          overdue: d.dueDate < today,
          dueToday: d.dueDate === today,
        }));
      return {
        entries,
        debts: debtList,
        reminders,
        budget,
        totals: {
          totalIncomeCents,
          totalOutflowCents,
          cashCents,
          debtCents: debtList.reduce((sum, d) => sum + d.remainingCents, 0),
        },
        user: { name: ctx.user.name ?? "" },
      };
    }),
    addIncome: protectedProcedure
      .input(
        z.object({ label: labelSchema, amount: amountSchema, date: dateSchema })
      )
      .mutation(async ({ ctx, input }) => {
        assertNotFuture(input.date);
        const db = requireDb(await getDb());
        return db.transaction(async tx => {
          await tx
            .select({ id: users.id })
            .from(users)
            .where(eq(users.id, ctx.user.id))
            .for("update");
          await tx.insert(ledgerEntries).values({
            userId: ctx.user.id,
            kind: "income",
            label: input.label,
            amountCents: input.amount,
            entryDate: input.date,
          });
          const allEntries = await tx
            .select({
              kind: ledgerEntries.kind,
              amountCents: ledgerEntries.amountCents,
              entryDate: ledgerEntries.entryDate,
            })
            .from(ledgerEntries)
            .where(eq(ledgerEntries.userId, ctx.user.id));
          const budget = budgetState(allEntries);
          const unspentIncomeThisMonth = budget.incomeCents - budget.spentCents;
          const debtRows = await tx
            .select()
            .from(debts)
            .where(eq(debts.userId, ctx.user.id))
            .orderBy(debts.dueDate);
          const payments = await tx
            .select({
              debtId: ledgerEntries.debtId,
              amountCents: ledgerEntries.amountCents,
            })
            .from(ledgerEntries)
            .where(
              and(
                eq(ledgerEntries.userId, ctx.user.id),
                eq(ledgerEntries.kind, "debt_payment")
              )
            );
          const paidByDebt = new Map<number, number>();
          for (const payment of payments) {
            if (payment.debtId !== null) {
              paidByDebt.set(
                payment.debtId,
                (paidByDebt.get(payment.debtId) ?? 0) + payment.amountCents
              );
            }
          }
          let amountForDueDebts = budget.spendableCents;
          const debtSuggestions = debtRows
            .filter(
              debt =>
                debt.dueDate <= reminderWindowEnd() &&
                debt.originalCents > (paidByDebt.get(debt.id) ?? 0)
            )
            .map(debt => {
              const remainingCents =
                debt.originalCents - (paidByDebt.get(debt.id) ?? 0);
              const suggestedPaymentCents = Math.min(
                amountForDueDebts,
                remainingCents
              );
              amountForDueDebts -= suggestedPaymentCents;
              return {
                label: debt.label,
                creditor: debt.creditor,
                dueDate: debt.dueDate,
                remainingCents,
                suggestedPaymentCents,
              };
            });
          return {
            budget,
            proposal:
              input.date.slice(0, 7) === budget.monthKey
                ? {
                    newIncomeCents: input.amount,
                    protectedReserveCents: budget.isMonthEnd
                      ? 0
                      : Math.max(
                          0,
                          Math.floor(budget.incomeCents * 0.3) -
                            Math.max(0, budget.spentCents - budget.capCents)
                        ),
                    availableWithinLimitCents: budget.spendableCents,
                    unspentIncomeCents: Math.max(0, unspentIncomeThisMonth),
                    debtSuggestions,
                    needsSuggestionCents: amountForDueDebts,
                  }
                : null,
          };
        });
      }),
    addExpense: protectedProcedure
      .input(
        z.object({ label: labelSchema, amount: amountSchema, date: dateSchema })
      )
      .mutation(async ({ ctx, input }) => {
        assertNotFuture(input.date);
        const db = requireDb(await getDb());
        return db.transaction(async tx => {
          await tx
            .select({ id: users.id })
            .from(users)
            .where(eq(users.id, ctx.user.id))
            .for("update");
          const entries = await tx
            .select({
              kind: ledgerEntries.kind,
              amountCents: ledgerEntries.amountCents,
              entryDate: ledgerEntries.entryDate,
            })
            .from(ledgerEntries)
            .where(eq(ledgerEntries.userId, ctx.user.id));
          const budget = budgetState(entries);
          if (
            !budget.isMonthEnd &&
            input.date.slice(0, 7) === budget.monthKey &&
            input.amount > budget.spendableCents
          )
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: `Dépense refusée : il ne reste que ${(budget.spendableCents / 100).toFixed(2)} dans la limite mensuelle de 70 %.`,
            });
          await tx.insert(ledgerEntries).values({
            userId: ctx.user.id,
            kind: "expense",
            label: input.label,
            amountCents: input.amount,
            entryDate: input.date,
          });
          return { success: true };
        });
      }),
    addDebt: protectedProcedure
      .input(
        z.object({
          label: labelSchema,
          creditor: creditorSchema,
          amount: amountSchema,
          dueDate: dateSchema,
        })
      )
      .mutation(async ({ ctx, input }) => {
        const db = requireDb(await getDb());
        await db.insert(debts).values({
          userId: ctx.user.id,
          label: input.label,
          creditor: input.creditor,
          originalCents: input.amount,
          dueDate: input.dueDate,
        });
        return { success: true };
      }),
    payDebt: protectedProcedure
      .input(
        z.object({
          debtId: z.number().int().positive(),
          label: labelSchema,
          amount: amountSchema,
          date: dateSchema,
        })
      )
      .mutation(async ({ ctx, input }) => {
        assertNotFuture(input.date);
        const db = requireDb(await getDb());
        return db.transaction(async tx => {
          await tx
            .select({ id: users.id })
            .from(users)
            .where(eq(users.id, ctx.user.id))
            .for("update");
          const debt = (
            await tx
              .select()
              .from(debts)
              .where(
                and(eq(debts.id, input.debtId), eq(debts.userId, ctx.user.id))
              )
              .limit(1)
          )[0];
          if (!debt)
            throw new TRPCError({
              code: "NOT_FOUND",
              message: "Cette dette est introuvable dans votre carnet.",
            });
          const entries = await tx
            .select()
            .from(ledgerEntries)
            .where(eq(ledgerEntries.userId, ctx.user.id));
          const paid = entries
            .filter(e => e.kind === "debt_payment" && e.debtId === debt.id)
            .reduce((sum, e) => sum + e.amountCents, 0);
          const remaining = debt.originalCents - paid;
          if (input.amount > remaining)
            throw new TRPCError({
              code: "BAD_REQUEST",
              message:
                "Le remboursement dépasse le solde restant de cette dette.",
            });
          const budget = budgetState(entries);
          if (
            !budget.isMonthEnd &&
            input.date.slice(0, 7) === budget.monthKey &&
            input.amount > budget.spendableCents
          )
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: `Remboursement refusé : il ne reste que ${(budget.spendableCents / 100).toFixed(2)} dans la limite mensuelle de 70 %.`,
            });
          await tx.insert(ledgerEntries).values({
            userId: ctx.user.id,
            debtId: debt.id,
            kind: "debt_payment",
            label: input.label,
            amountCents: input.amount,
            entryDate: input.date,
          });
          return { success: true, remainingCents: remaining - input.amount };
        });
      }),
  }),
});

export type AppRouter = typeof appRouter;
