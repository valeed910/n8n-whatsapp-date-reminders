# n8n WhatsApp Date Reminders

Automatic WhatsApp reminders for recurring dates (membership fees, renewals, appointments), driven by a Google Sheet. No manual follow-ups: add a row, reminders go out on their own.

![Workflow](workflow.png)

## How it works

Schedule Trigger (hourly) -> Apps Script GET (read sheet) -> Code (find due members) -> WAHA (send WhatsApp) -> Apps Script POST (mark as reminded)

- Each row has a start date. Due date repeats every month (start + 1 month, + 2 months, ...).
- The reminder goes out the day after each due date.
- If the machine was off for days, only the latest due reminder is sent (no flood of old ones).
- The "Reminder Sent" column stores the due date already reminded, so nobody gets the same reminder twice.
- Messages are sent 1 per 5 seconds to reduce WhatsApp ban risk.

## Tech stack

- [n8n](https://n8n.io) for the workflow
- Google Sheets as the database
- Google Apps Script web app as a token-protected bridge (no Google OAuth setup in n8n)
- [WAHA](https://waha.devlike.pro) (Docker) for sending WhatsApp messages

## Sheet columns

| A | B | C | D | E |
|---|---|---|---|---|
| Member Names | Whatsapp Number | Joining Date | Expiry Date | Reminder Sent |

- **Header names must match exactly** (the Code node and `Code.gs` read them). Rename them only if you also edit the code.
- **Reminder Sent must stay in column E** (`Code.gs` writes there). Leave it empty; the workflow fills it.
- **Expiry Date (column D)** is display-only. Put this formula in D2 and drag it down:
  ```
  =IF(C2="","",EDATE(C2,MAX(1,IFERROR(DATEDIF(C2,TODAY(),"M")+IF(EDATE(C2,DATEDIF(C2,TODAY(),"M"))<TODAY(),1,0),1))))
  ```
  The reminder logic itself uses only Joining Date.
- Dates are DD/MM/YYYY (set the Sheet locale accordingly). Phone numbers are 10 digits (91 is added automatically).
- Delete a member's row to stop their reminders.

## Setup

1. **Sheet:** create the sheet with the columns above.
2. **Apps Script:** Extensions -> Apps Script, paste `Code.gs`, set your own `API_TOKEN`, then Deploy -> New deployment -> Web app (Execute as: Me, Access: Anyone). Copy the web app URL.
3. **WAHA:**
   ```bash
   docker run -d --name waha -p 3000:3000 --restart unless-stopped -v waha_sessions:/app/.sessions devlikeapro/waha
   ```
   Open http://localhost:3000, start a session named `default`, scan the QR with the sending number.
4. **n8n:** import `workflow.json`.
5. In the workflow replace `YOUR_DEPLOYMENT_ID` and `YOUR_API_TOKEN` (both Apps Script nodes), and create a Header Auth credential (`X-Api-Key`) for the WAHA node.
6. Test with one row using your own number, then publish the workflow.

## Docker Compose (optional, untested)

`docker-compose.yml` starts n8n and WAHA together. It has not been tested yet, so treat it as a starting point. Copy `.env.example` to `.env`, set your own `WAHA_API_KEY`, then run `docker compose up -d`. When using compose, change the WAHA node URL to `http://waha:3000/api/sendText` and send the key in the `X-Api-Key` header.

## Customize

Edit the message text in the WAHA node, and the repeat logic in the Code node.

## Warning

WAHA is unofficial. Using it can get a WhatsApp number banned. Use a separate number and keep message volume low. Never commit real tokens or deployment URLs.
