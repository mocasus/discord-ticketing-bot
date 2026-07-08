# 🎫 Discord Ticketing Bot

A public Discord bot for ticketing + auto-order with inline buttons. Single-seller e-commerce per server — buyers browse a catalog, click "Buy", and get a private ticket thread with an invoice.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)
![discord.js](https://img.shields.io/badge/discord.js-v14-purple)

## ✨ Features

- **Store Setup** — Configure store name, bank details, and QRIS per server
- **Product Catalog** — Add products with price, stock, category, and image
- **Auto Ticket** — Each checkout creates a private thread (buyer + seller)
- **Invoice** — Auto-generated invoice with payment details in the ticket
- **Order Management** — Confirm/reject orders with slash commands
- **Inline Buttons** — Full button-driven UX, no typing required

## 🚀 Quick Start

### Prerequisites

- Node.js >= 18
- A Discord bot application ([create one here](https://discord.com/developers/applications))

### Install

```bash
git clone https://github.com/mocasus/discord-ticketing-bot.git
cd discord-ticketing-bot
npm install
cp .env.example .env
# Edit .env with your bot token and client ID
```

### Register Slash Commands

```bash
npm run register
```

### Run

```bash
npm start
```

### Deploy as systemd service

```bash
sudo cp bot.service /etc/systemd/system/
sudo systemctl enable --now bot
```

## 📋 Commands

| Command | Description | Permission |
|---------|-------------|------------|
| `/setupstore` | Configure store (name, bank, QRIS, etc.) | Administrator |
| `/addproduct` | Add a product to the catalog | Administrator |
| `/removeproduct` | Remove a product by ID | Administrator |
| `/catalog` | Display the product catalog | Everyone |
| `/orders` | View orders (filter by status) | Administrator |
| `/confirm` | Confirm an order and close ticket | Administrator |
| `/reject` | Reject an order and close ticket | Administrator |

## 🔄 Order Flow

```
Admin: /setupstore → set store name, bank, QRIS
Admin: /addproduct → add products to catalog
    ↓
Buyer: /catalog → browse products → click "🛒 Buy"
    ↓
Bot creates private thread (buyer + seller only)
Bot sends invoice with bank details + QRIS
    ↓
Seller: /confirm <code> → order confirmed, ticket archived
Seller: /reject <code> → order rejected, ticket archived
```

## 🏗️ Architecture

```
src/
├── index.js              # Main entry point
├── deploy-commands.js     # Slash command registration
├── database.js            # SQLite schema + queries
├── commands/              # Slash command handlers
│   ├── setupstore.js
│   ├── addproduct.js
│   ├── removeproduct.js
│   ├── catalog.js
│   ├── orders.js
│   ├── confirm.js
│   └── reject.js
├── handlers/              # Interaction handlers
│   ├── button.js          # Buy button → ticket creation
│   └── ticket.js          # Thread auto-close
└── utils/
    └── embed.js           # Embed builders + invoice generator
```

## 🛠️ Tech Stack

- **discord.js v14** — Discord API wrapper
- **better-sqlite3** — Embedded database (no external DB needed)
- **dotenv** — Environment variable management

## 📄 License

MIT © [mocasus](https://github.com/mocasus)
