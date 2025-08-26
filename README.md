# Expense Split Tracker

A full-featured expense splitting application built with Next.js, TypeScript, and MongoDB. This application allows users to create groups, add expenses, and track balances between group members.

## Problem Statement

When people share expenses in groups (roommates, trips, events), tracking who owes whom becomes complex. This application simplifies expense management by:

1. Allowing users to create groups and add members
2. Recording expenses with different split types (equal, exact amounts, percentages)
3. Calculating balances between group members
4. Simplifying debts to minimize the number of transactions needed for settlement

## Approach

### Architecture

The application uses a Next.js backend with API routes to provide RESTful endpoints. MongoDB with Mongoose is used for data storage. The main components are:

- **API Routes**: Handle HTTP requests and responses
- **Models**: Define the data structure using Mongoose schemas
- **Services**: Implement business logic, especially for balance calculations and debt simplification

### Debt Simplification Algorithm

The debt simplification algorithm uses a greedy approach to minimize the number of transactions:

1. Calculate the net balance for each user (positive for creditors, negative for debtors)
2. Sort creditors by descending balance and debtors by ascending balance (most negative first)
3. Iteratively match the largest creditor with the largest debtor:
   - Create a transaction from the debtor to the creditor for the minimum of their absolute balances
   - Update their balances accordingly
   - Move to the next person if their balance is settled

This approach ensures the minimum number of transactions while settling all debts.

## Setup Instructions

### Prerequisites

- Node.js (v14 or later)
- npm or yarn
- MongoDB (local installation or MongoDB Atlas account)

### Environment Variables

Create a `.env.local` file in the root directory with the following variables:

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/pages/api-reference/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `pages/index.tsx`. The page auto-updates as you edit the file.

[API routes](https://nextjs.org/docs/pages/building-your-application/routing/api-routes) can be accessed on [http://localhost:3000/api/hello](http://localhost:3000/api/hello). This endpoint can be edited in `pages/api/hello.ts`.

The `pages/api` directory is mapped to `/api/*`. Files in this directory are treated as [API routes](https://nextjs.org/docs/pages/building-your-application/routing/api-routes) instead of React pages.

This project uses [`next/font`](https://nextjs.org/docs/pages/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

