# 🎫 Discord Ticketing Bot

A public Discord bot for ticketing + auto-order with inline buttons. Single-seller e-commerce per server — buyers browse a paginated catalog, confirm checkout, and get a private ticket thread with a styled invoice.

![Version](https://img.shields.io/badge/version-1.1.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)
![discord.js](https://img.shields.io/badge/discord.js-v14-purple)

## ✨ Features

- **Paginated Catalog** — Browse products with ◀️ ▶️ buttons, one embed at a time
- **Confirm Checkout** — Two-step flow: review order → confirm or cancel before ticket creation
- **Private Ticket Threads** — Each order creates a private thread (buyer + seller only)
- **Styled Invoice** — Detailed invoice with bank details, QRIS, order ID, timestamps, and expiry timer
- **Order Management** — Confirm/reject orders with slash commands
- **Inline Buttons** — Full button-driven UX, no typing required
- **Order Logging** — Auto-log new orders to a designated channel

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
| `/catalog` | Display the product catalog (paginated) | Everyone |
| `/orders` | View orders (filter by status) | Administrator |
| `/confirm` | Confirm an order and close ticket | Administrator |
| `/reject` | Reject an order and close ticket | Administrator |

## 🔄 Order Flow

```
Admin: /setupstore → set store name, bank, QRIS
Admin: /addproduct → add products to catalog

Buyer: /catalog → browse with ◀️ ▶️ → click 🛒 Buy
    ↓
Bot shows confirmation embed (✅ Confirm / ❌ Cancel)
    ↓
Buyer: ✅ Confirm → bot creates private ticket thread
Bot sends invoice with bank details + QRIS + expiry timer
    ↓
Seller: /confirm <code> → order confirmed, ticket archived
Seller: /reject <code> → order rejected, ticket archived
```

## 🏗️ Architecture

```
src/
├── index.js              # Main entry point + event handlers
├── deploy-commands.js     # Slash command registration
├── database.js            # SQLite schema + queries
├── commands/              # Slash command handlers
│   ├── setupstore.js      # Store configuration
│   ├── addproduct.js      # Add product
│   ├── removeproduct.js   # Remove product
│   ├── catalog.js         # Paginated catalog view
│   ├── orders.js          # Order list (filterable)
│   ├── confirm.js         # Confirm order → close ticket
│   └── reject.js          # Reject order → close ticket
├── handlers/              # Interaction handlers
│   ├── button.js          # Pagination + buy + confirm/cancel flow
│   ├── catalog.js         # In-memory pagination sessions
│   └── ticket.js          # Thread auto-close handler
└── utils/
    └── embed.js           # Embed builders + invoice generator
```

## 🎨 UX Details

### Catalog Pagination
- One product per embed, navigate with ◀️ ▶️
- Shows current position (e.g. "Product 2 of 5")
- Auto-expires after 5 minutes of inactivity
- Buy button always visible

### Checkout Confirmation
- Two-step flow prevents accidental purchases
- Shows product name, price, and stock before proceeding
- ✅ Confirm creates ticket, ❌ Cancel dismisses

### Invoice
- Order code, product name, amount due
- Bank transfer details (bank, account, holder)
- QRIS image support
- Discord timestamp + relative expiry (24h)
- Status indicator (🟡 pending, 🟢 confirmed, 🔴 rejected)

## 🛠️ Tech Stack

- **discord.js v14** — Discord API wrapper
- **better-sqlite3** — Embedded database (no external DB needed)
- **dotenv** — Environment variable management

## 📄 License

MIT © [mocasus](https://github.com/mocasus)
