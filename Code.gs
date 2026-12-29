/**
 * Google Apps Script — Email Notification for "DATA COLLECTION" Form / Sheet
 *
 * SETUP (1 minute):
 * 1. Open your Google Form -> Responses -> click "Link to Sheets".
 * 2. Open the linked Google Sheet -> Extensions -> Apps Script.
 * 3. Paste this entire file into Code.gs and click Save.
 * 4. Go to Triggers (clock icon on the left) -> Add Trigger:
 *      - Choose which function to run: onFormSubmit
 *      - Select event source: From spreadsheet
 *      - Select event type: On form submit
 * 5. Save and complete the one-time Google permission prompt.
 *
 * Once enabled, every submission (from the web app OR the Google Form itself)
 * updates the Google Sheet AND sends an email to RECIPIENT_EMAIL.
 */

const RECIPIENT_EMAIL = "shettypreethana@gmail.com";

/**
 * Trigger handler for both Spreadsheet "On form submit" and Form "On form submit".
 */
function onFormSubmit(e) {
  const data = extractSubmissionData(e);
  const subject = `New Data Collection Entry: ${data.name || "Unknown"}`;

  const plainBody = [
    "A new response has been submitted to the Data Collection form.",
    "",
    `Name:      ${data.name || "—"}`,
    `Gender:    ${data.gender || "—"}`,
    `Age:       ${data.age || "—"}`,
    `Timestamp: ${data.timestamp}`,
    "",
    "This entry has also been recorded in your linked Google Sheet.",
  ].join("\n");

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; color: #111827; max-width: 520px; line-height: 1.5;">
      <h2 style="color: #0f2438; margin: 0 0 12px;">New Data Collection Submission</h2>
      <p style="margin: 0 0 16px; color: #4b5563;">
        A new response has been recorded in your Google Sheet.
      </p>
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #e5e7eb;">
        <tr>
          <td style="padding: 10px 12px; font-weight: bold; background: #f9fafb; border-bottom: 1px solid #e5e7eb; width: 32%;">Name</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(data.name || "—")}</td>
        </tr>
        <tr>
          <td style="padding: 10px 12px; font-weight: bold; background: #f9fafb; border-bottom: 1px solid #e5e7eb;">Gender</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(data.gender || "—")}</td>
        </tr>
        <tr>
          <td style="padding: 10px 12px; font-weight: bold; background: #f9fafb; border-bottom: 1px solid #e5e7eb;">Age</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(data.age || "—")}</td>
        </tr>
        <tr>
          <td style="padding: 10px 12px; font-weight: bold; background: #f9fafb;">Timestamp</td>
          <td style="padding: 10px 12px;">${escapeHtml(data.timestamp)}</td>
        </tr>
      </table>
    </div>
  `;

  MailApp.sendEmail({
    to: RECIPIENT_EMAIL,
    subject: subject,
    body: plainBody,
    htmlBody: htmlBody,
  });
}

/**
 * Extracts NAME, AGE, GENDER, and Timestamp cleanly (handles trailing spaces
 * such as "NAME " in the Google Form question title).
 */
function extractSubmissionData(e) {
  const result = {
    name: "",
    age: "",
    gender: "",
    timestamp: new Date().toLocaleString(),
  };

  if (!e) return result;

  // Case 1: Trigger attached to the linked Google Sheet
  if (e.namedValues) {
    Object.keys(e.namedValues).forEach((rawKey) => {
      const key = rawKey.trim().toUpperCase();
      const val = Array.isArray(e.namedValues[rawKey])
        ? e.namedValues[rawKey].join(", ").trim()
        : String(e.namedValues[rawKey] || "").trim();

      if (key === "NAME") result.name = val;
      else if (key === "AGE") result.age = val;
      else if (key === "GENDER") result.gender = val;
      else if (key === "TIMESTAMP" && val) result.timestamp = val;
    });
    return result;
  }

  // Case 2: Trigger attached directly to the Google Form
  if (e.response) {
    result.timestamp = e.response.getTimestamp().toLocaleString();
    e.response.getItemResponses().forEach((itemResponse) => {
      const key = itemResponse.getItem().getTitle().trim().toUpperCase();
      const val = String(itemResponse.getResponse() || "").trim();

      if (key === "NAME") result.name = val;
      else if (key === "AGE") result.age = val;
      else if (key === "GENDER") result.gender = val;
    });
  }

  return result;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Optional helper: run once from the Apps Script editor to verify email sending.
 */
function testSendEmail() {
  onFormSubmit({
    namedValues: {
      "Timestamp": [new Date().toLocaleString()],
      "NAME ": ["Test User"],
      "AGE": ["28"],
      "GENDER": ["FEMALE"],
    },
  });
}
