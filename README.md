# Taarak Rewards: till

This is the cashier's side of a shop loyalty card. The cashier scans a customer's phone, enters the sale, and the customer's points update.

**The shop is fictional.** All members and sales are made up, and everything resets every night.

**[Open the till](https://taarak-front.vercel.app)**

## Try it in one minute

1. Open the till and choose a shop.
2. Click **Try a sample customer**.
3. Enter an amount, such as `15000`.
4. Click **Confirm sale**.

To see both sides, [open the app](https://taarakmobile.vercel.app) in another tab. Copy your card number from the app and paste it into the till.

**[Read how the whole project works](https://github.com/bluVshal/taarak_back/blob/main/docs/HOW-IT-WORKS.md)**

## The three parts

| Part | What it does |
|---|---|
| [API](https://github.com/bluVshal/taarak_back) | Stores everything and checks the rules |
| **Till** (this repo) | Where the cashier scans a card and enters a sale |
| [App](https://github.com/bluVshal/taarak_mobile) | Where the customer sees their card and points |

## Ways to find a member

- Scan with a camera.
- Type or paste the card number.
- Use a USB scanner that types the number and presses Enter. This has not been tested with a real scanner.

The barcode earns points. Spending points needs the QR code.

## Problems it solves

### Reading codes on a real phone

The first code reader missed 5 of 9 realistic test pictures. They were near, far, blurred or tilted.

The new reader read all 9. It also looks at smaller and turned copies of each picture. Scanning was then tested with a real camera and phone.

The reader downloads only when the camera opens.

### Losing the connection during a sale

The sale may already be saved, even if the till gets no answer. The till keeps the sale's id and locks the amount, so trying again is safe.

If the cashier leaves the sale instead, the till warns them first.

### Camera problems

The till explains whether there is no camera, the camera was refused, or another app is using it.

## Built with

React 19, Vite and zxing-wasm (reads the codes).

## Run it on your computer

Start the [API](https://github.com/bluVshal/taarak_back#run-it-on-your-computer) first. Then run:

```sh
npm install
npm run dev
```

The till starts at http://localhost:5181.

### Setting

| Name | What it is for |
|---|---|
| `VITE_API_URL` | The API's web address. Needed only online. |

## Limits of the demo

- Anyone can open a demo till. A real shop would need staff accounts.
- Reloading the page during an unfinished sale loses the sale's id. The cashier should check the recent sales before trying again.
- The shop pictures are drawings.
