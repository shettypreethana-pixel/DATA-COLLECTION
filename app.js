(() => {
  "use strict";

  // Linked Google Form configuration (extracted from the published form).
  // Submitting to formResponse saves directly to the Google Form & its linked Sheet.
  const CONFIG = {
    formActionUrl:
      "https://docs.google.com/forms/d/e/1FAIpQLSdbZglWDJwFgA3DSRarAOA-xih3N8FkOyg53ykQ1vM1tFiwkw/formResponse",
    fields: {
      name: "entry.189055832",   // "NAME " (short text)
      age: "entry.496436963",    // "AGE" (short text)
      gender: "entry.1552879159" // "GENDER" (radio: "MALE" | "FEMALE")
    },
    storageKey: "data_collector_submissions_v1",
    maxHistory: 50,
  };

  const form = document.getElementById("data-form");
  const nameInput = document.getElementById("name");
  const ageInput = document.getElementById("age");
  const submitBtn = document.getElementById("submit-btn");
  const btnSpinner = submitBtn.querySelector(".btn-spinner");
  const btnText = submitBtn.querySelector(".btn-text");
  const formError = document.getElementById("form-error");

  const nameError = document.getElementById("name-error");
  const genderError = document.getElementById("gender-error");
  const ageError = document.getElementById("age-error");

  const successPanel = document.getElementById("success-panel");
  const summaryName = document.getElementById("summary-name");
  const summaryGender = document.getElementById("summary-gender");
  const summaryAge = document.getElementById("summary-age");
  const summaryTime = document.getElementById("summary-time");
  const resetBtn = document.getElementById("reset-btn");

  const historySection = document.getElementById("history-section");
  const historyTbody = document.getElementById("history-tbody");
  const exportCsvBtn = document.getElementById("export-csv-btn");
  const clearHistoryBtn = document.getElementById("clear-history-btn");

  function getSelectedGender() {
    const checked = form.querySelector('input[name="gender"]:checked');
    return checked ? checked.value : "";
  }

  function setFieldError(errorEl, inputEl, message) {
    if (message) {
      errorEl.textContent = message;
      errorEl.hidden = false;
      if (inputEl) inputEl.classList.add("invalid");
    } else {
      errorEl.textContent = "";
      errorEl.hidden = true;
      if (inputEl) inputEl.classList.remove("invalid");
    }
  }

  function clearErrors() {
    setFieldError(nameError, nameInput, "");
    setFieldError(genderError, null, "");
    setFieldError(ageError, ageInput, "");
    formError.textContent = "";
    formError.hidden = true;
  }

  function validate() {
    clearErrors();
    let valid = true;

    const name = nameInput.value.trim();
    const gender = getSelectedGender();
    const ageRaw = ageInput.value.trim();
    const ageNum = Number(ageRaw);

    if (!name) {
      setFieldError(nameError, nameInput, "Please enter a name.");
      valid = false;
    } else if (name.length < 2) {
      setFieldError(nameError, nameInput, "Name must be at least 2 characters.");
      valid = false;
    }

    if (gender !== "MALE" && gender !== "FEMALE") {
      setFieldError(genderError, null, "Please select a gender.");
      valid = false;
    }

    if (!ageRaw) {
      setFieldError(ageError, ageInput, "Please enter an age.");
      valid = false;
    } else if (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 120) {
      setFieldError(ageError, ageInput, "Enter a whole number between 1 and 120.");
      valid = false;
    }

    if (!valid) return null;

    return {
      name,
      gender,
      age: String(ageNum),
    };
  }

  function setSubmitting(isSubmitting) {
    submitBtn.disabled = isSubmitting;
    btnSpinner.hidden = !isSubmitting;
    btnText.textContent = isSubmitting ? "Submitting..." : "Submit";
  }

  function formatGender(value) {
    if (value === "MALE") return "Male";
    if (value === "FEMALE") return "Female";
    return value;
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(CONFIG.storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveHistory(items) {
    try {
      localStorage.setItem(
        CONFIG.storageKey,
        JSON.stringify(items.slice(0, CONFIG.maxHistory))
      );
    } catch {
      // Ignore storage quota or private-browsing errors.
    }
  }

  function renderHistory() {
    const items = loadHistory();
    historyTbody.textContent = "";

    if (items.length === 0) {
      historySection.hidden = true;
      return;
    }

    historySection.hidden = false;
    const fragment = document.createDocumentFragment();

    for (const entry of items) {
      const tr = document.createElement("tr");

      const tdName = document.createElement("td");
      tdName.textContent = entry.name;

      const tdGender = document.createElement("td");
      tdGender.textContent = formatGender(entry.gender);

      const tdAge = document.createElement("td");
      tdAge.textContent = entry.age;

      const tdTime = document.createElement("td");
      tdTime.textContent = entry.timeLabel;

      tr.append(tdName, tdGender, tdAge, tdTime);
      fragment.appendChild(tr);
    }

    historyTbody.appendChild(fragment);
  }

  function csvCell(value) {
    const str = String(value ?? "");
    const safe = /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
    return `"${safe.replace(/"/g, '""')}"`;
  }

  function exportCsv() {
    const items = loadHistory();
    if (items.length === 0) return;

    const rows = [
      ["Name", "Gender", "Age", "Submitted At"].map(csvCell).join(","),
      ...items.map((item) =>
        [item.name, formatGender(item.gender), item.age, item.isoTime]
          .map(csvCell)
          .join(",")
      ),
    ];

    const blob = new Blob([rows.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "data-collection-submissions.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function submitToGoogleForm(data) {
    const body = new URLSearchParams();
    body.append(CONFIG.fields.name, data.name);
    body.append(CONFIG.fields.age, data.age);
    body.append(CONFIG.fields.gender, data.gender);

    // Google Forms does not return CORS headers for formResponse POSTs, so no-cors
    // submits the payload cleanly while preventing a page redirect.
    await fetch(CONFIG.formActionUrl, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
      },
      body: body.toString(),
    });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = validate();
    if (!data) return;

    setSubmitting(true);

    try {
      await submitToGoogleForm(data);

      const now = new Date();
      const timeLabel = now.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      });

      const record = {
        name: data.name,
        gender: data.gender,
        age: data.age,
        isoTime: now.toISOString(),
        timeLabel,
      };

      const history = loadHistory();
      history.unshift(record);
      saveHistory(history);
      renderHistory();

      summaryName.textContent = record.name;
      summaryGender.textContent = formatGender(record.gender);
      summaryAge.textContent = record.age;
      summaryTime.textContent = record.timeLabel;

      form.hidden = true;
      successPanel.hidden = false;
    } catch (err) {
      formError.textContent =
        "Could not send your submission. Please check your internet connection and try again.";
      formError.hidden = false;
      console.error("Submission error:", err);
    } finally {
      setSubmitting(false);
    }
  });

  // Clear field errors as the user edits.
  nameInput.addEventListener("input", () => setFieldError(nameError, nameInput, ""));
  ageInput.addEventListener("input", () => setFieldError(ageError, ageInput, ""));
  form.querySelectorAll('input[name="gender"]').forEach((radio) => {
    radio.addEventListener("change", () => setFieldError(genderError, null, ""));
  });

  resetBtn.addEventListener("click", () => {
    form.reset();
    clearErrors();
    successPanel.hidden = true;
    form.hidden = false;
    nameInput.focus();
  });

  exportCsvBtn.addEventListener("click", exportCsv);

  clearHistoryBtn.addEventListener("click", () => {
    saveHistory([]);
    renderHistory();
  });

  renderHistory();
})();
