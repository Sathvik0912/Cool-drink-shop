# Anushka Enterprises

A web app for managing a shop's products, stock and billing, built with Node.js and Supabase.

## Features

- Products with images, units, cost, MRP, GST% and stock alerts
- Purchase (buys) and sales records, with totals and profit
- Unit conversions
- Customer carts, estimated bills and GST invoices
- Login, signup, password confirmation for edits and deletions, and an activity log

## Requirements

- Node.js 20 or newer
- A [Supabase](https://supabase.com) project

## Setup

1. Install the dependencies:

   ```bash
   npm install
   ```

2. In Supabase, open **SQL Editor** and run `supabase_tables.sql`.

3. Create a `.env` file in the project folder:

   ```
   SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_KEY=your-secret-key
   ```

   Use the secret (or `service_role`) key. The tables block the publishable/anon key.

4. Start the server:

   ```bash
   node app.js
   ```

5. Open http://localhost:3000, sign up, then log in. If email confirmation is enabled in Supabase, confirm your email first.

## Project structure

| File | Purpose |
|---|---|
| `app.js` | Server and API routes |
| `login.js`, `signup.js` | Login and signup pages |
| `main.js` | Main page |
| `auth.js` | Session checks, password confirmation, logout |
| `products.js`, `images.js` | Products and product images |
| `buys.js`, `total-bought.js` | Purchases |
| `sales.js`, `total-sold.js`, `profit.js` | Sales and profit |
| `cart.js`, `estimated-bill.js` | Customer carts, bills and invoices |
| `convert.js` | Unit conversions |
| `images/` | Uploaded product images |

## Security notes

- Never commit `.env`. Make sure it is listed in `.gitignore`.
- The data API routes do not currently check for a login. Do not expose the server to the internet until they do.
- Anyone who can reach the server can create an account.

## Backup

Product images are stored in the local `images/` folder, not in Supabase. Back up that folder along with your database.
