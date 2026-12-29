# Data Collection App

A simple, responsive web app for collecting **Name**, **Gender**, and **Age** entries and submitting them directly to a Google Form (linked to Google Sheets) with email notifications via Google Apps Script.

## Files

- `index.html` — Form UI with validation, confirmation summary, local history, and setup instructions.
- `styles.css` — Responsive styling.
- `app.js` — Client-side validation, Google Form submission (`formResponse`), `localStorage` submission history, and CSV export.
- `Code.gs` — Google Apps Script to email `shettypreethana@gmail.com` on every form submission.

## Setup

1. Open your Google Form → **Responses** → **Link to Sheets**.
2. Open the linked Google Sheet → **Extensions → Apps Script**.
3. Paste the contents of `Code.gs` and save.
4. Go to **Triggers** (clock icon) → **Add Trigger**:
   - Function: `onFormSubmit`
   - Event source: **From spreadsheet**
   - Event type: **On form submit**
5. Save and approve the one-time Google authorization prompt.

## Usage

Open `index.html` in a browser (or host it with GitHub Pages) and submit an entry.
