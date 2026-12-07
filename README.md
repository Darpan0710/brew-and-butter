# Brew & Butter ☕

**An animated café website with online ordering, table reservations and an owner dashboard.**

A portfolio demo for a fictional 100% vegetarian & eggless specialty café in Satellite, Ahmedabad.

**Live demo:** [https://brew-and-butter-cafe.vercel.app](https://brew-and-butter-cafe.vercel.app)

**Admin demo:** [https://brew-and-butter-cafe.vercel.app/admin/login](https://brew-and-butter-cafe.vercel.app/admin/login)

**GitHub:** [https://github.com/Darpan0710/brew-and-butter](https://github.com/Darpan0710/brew-and-butter)

> **About this project:** Brew & Butter is a portfolio demonstration. The café is fictional, online payment is simulated, and the deployed demo stores its data in your own browser. See [How the demo works](#how-the-demo-works) and [Limitations](#limitations).

---

## Table of contents

- [Features](#features)
- [How the demo works](#how-the-demo-works)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Technical highlights](#technical-highlights)
- [Project structure](#project-structure)
- [Limitations](#limitations)
- [Roadmap](#roadmap)
- [Using this for a real café](#using-this-for-a-real-café)
- [Author](#author)

---

## Features

### For customers

- **Animated, mobile-first storefront** with a menu, gallery, testimonials and seasonal specials
- **Interactive menu** with categories, search, filters and item customisations (add-ons that change the price)
- **Cart and checkout** for café pickup or delivery
- **Pickup time slots** and **area-based delivery fees** for Ahmedabad
- **Order tracking** with an order number and a private lookup token
- **Table reservations** with date validation, live time-slot availability and party-size limits
- **Installable as an app** (PWA)

### For the café owner (admin dashboard)

- **Dashboard** with today's orders and reservations, a 7-day sales overview and top-selling products
- **Order management** through a status flow: New → Accepted → Preparing → Ready / Out for delivery → Completed
- **Reservation management**: confirm, cancel, mark completed or no-show
- **Menu manager**: categories, items, availability (sold out) toggle and customisation options
- **Content manager**: gallery, hero text, promotional banner and testimonials
- **Store settings**: opening hours, GST rate, preparation time, pickup slots, delivery areas and fees, payment methods, reservation capacity and blocked dates

### Demo content

7 menu categories, 43 products and 10 gallery photographs, plus sample orders and reservations so the dashboard looks alive on the first visit.

---

## How the demo works

The project can run in two ways, and it's worth knowing which one you're looking at.

| | **Deployed demo (Vercel)** | **Local full-stack mode** |
|---|---|---|
| Frontend | React + Vite (static) | React + Vite |
| Backend | None, everything runs in the browser | Express server |
| Data storage | Seed data + browser `localStorage` | SQLite database |
| Admin login | Demo login (credentials shown on the login page) | Server-side sessions with hashed passwords |
| Data shared between visitors? | No, each visitor gets a private demo | Yes |

You can open the live demo, place orders, reserve a table and change menu items in the admin panel without affecting anyone else. Your changes stay in your browser, and clearing the site's data resets the demo.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS v4 |
| Routing | React Router |
| Animation | Motion |
| Icons | Lucide React |
| Backend (local mode) | Node.js, Express |
| Database (local mode) | SQLite |
| PWA | vite-plugin-pwa |
| Hosting | Vercel |

---

## Getting started

**Prerequisites:** Node.js 22 or newer and npm.

```bash
# Clone the repository
git clone https://github.com/Darpan0710/brew-and-butter.git
cd brew-and-butter

# Install dependencies
npm install

# Start the app
npm run dev
```

The app runs at **http://localhost:3000**.

Running locally starts the Express server with the SQLite database. The deployed Vercel demo runs without a server.

### Admin dashboard

Open **`/admin/login`**. Demo credentials are shown on the login page.

> The demo login is for demonstration only. A real deployment needs production-grade authentication.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the app in development mode |
| `npm run build` | Create a production build of the frontend |
| `npm run preview` | Preview the production build locally |
| `npm start` | Start the application server |
| `npm run lint` | Type-check the project with TypeScript |

---

## Technical highlights

These features are in the Express backend that powers local full-stack mode:

- **Server-side pricing.** Order totals, add-on prices, GST and delivery fees are recalculated from the menu database on the server. Prices sent by the browser are never trusted.
- **Atomic reservations.** Table bookings are checked and saved in one step per time slot, so a slot can't be overbooked by two people at once.
- **Input validation everywhere.** Orders, reservations, settings and content updates are validated before being saved, and unknown fields are rejected.
- **Admin security.** Hashed and salted passwords, `HttpOnly` session cookies, CSRF tokens on every write request, timing-safe token comparison and login rate limiting.
- **Private order tracking.** Customers need both the order number and a random lookup token, so orders can't be guessed or browsed.
- **Timezone-aware.** Reservation dates, daily sales and "today's orders" all use IST (Asia/Kolkata).
- **Typed end to end.** Shared TypeScript types between the frontend and the server.

---

## Project structure

```text
brew-and-butter/
├── src/
│   ├── components/    # Reusable UI components
│   ├── context/       # React context and app state
│   ├── data/          # Static demo data and seed snapshots
│   ├── lib/           # API abstraction and demo storage
│   ├── pages/         # Customer and admin pages
│   └── types/         # Shared TypeScript types
├── server/            # Database and server modules (local mode)
├── server.ts          # Express server and API routes (local mode)
├── public/            # Images, icons and static assets
├── vite.config.ts     # Vite and PWA configuration
├── vercel.json        # Vercel configuration
└── package.json
```

---

## Limitations

- **Payment is simulated.** The checkout demonstrates success, failure and cancellation, but no real money moves. Razorpay or another gateway is not integrated.
- **The deployed demo stores data in your browser.** Orders, reservations and admin changes are kept in `localStorage`, so they aren't shared with other visitors or devices.
- **Demo authentication.** The deployed admin login is not production-grade security.
- **Sample data.** The menu, prices, café details and records are made up.

---

## Roadmap

- [ ] Razorpay integration with server-side payment verification
- [ ] Hosted database (PostgreSQL / Supabase) for persistent multi-user data
- [ ] Production-grade authentication and roles
- [ ] WhatsApp and email notifications for new orders and reservations
- [ ] Spam protection on public order and reservation forms
- [ ] Automated end-to-end tests

---

## Using this for a real café

The branding, menu, prices, images, opening hours, delivery areas and homepage content can all be changed from the admin dashboard or the seed data. A real deployment would also need a hosted database, secure authentication and a real payment gateway, which are the first items on the roadmap above.

Want something like this for your café or restaurant? Get in touch: **darpanjhaveri0710@gmail.com**

---

## Author

**Darpan Jhaveri**, B.Tech CSE student, Ahmedabad, India

[GitHub](https://github.com/Darpan0710) · [LinkedIn](https://linkedin.com/in/darpan-jhaveri-067344409) · [Email](mailto:darpanjhaveri0710@gmail.com)
