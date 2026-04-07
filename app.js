const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyCLwLkvZzkG4ZaLOl9H5rL9UJDYMFSGPBg-fGLqNg7b6si2jCgqQ54fuPFPy1OfTFIEQ/exec';

const surveyForm = document.getElementById('surveyForm');
const submitBtn = document.getElementById('submitBtn');
const formMessage = document.getElementById('formMessage');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');

function setMessage(element, text, type = '') {
  element.textContent = text;
  element.className = `form-message ${type}`.trim();
}

function collectCheckedValues(name) {
  return Array.from(document.querySelectorAll(`input[name="${name}"]:checked`)).map((item) => item.value);
}

function getRadioValue(name) {
  return document.querySelector(`input[name="${name}"]:checked`)?.value || '';
}

function validateCheckboxGroupRequirements() {
  const groups = new Set(
    Array.from(document.querySelectorAll('input[required-group]')).map((input) => input.getAttribute('required-group'))
  );

  for (const groupName of groups) {
    const checked = document.querySelector(`input[name="${groupName}"]:checked`);
    if (!checked) {
      return false;
    }
  }

  return true;
}

function buildPayload() {
  const formData = new FormData(surveyForm);

  return {
    submittedAt: new Date().toISOString(),
    nationality: formData.get('nationality')?.trim() || '',
    studyCountry: formData.get('studyCountry')?.trim() || '',
    educationLevel: formData.get('educationLevel') || '',
    yearOfStudy: formData.get('yearOfStudy') || '',
    major: formData.get('major')?.trim() || '',
    techConfidence: formData.get('techConfidence') || '',
    aiFamiliarity: formData.get('aiFamiliarity') || '',
    aiTraining: formData.get('aiTraining') || '',
    usageFrequency: formData.get('usageFrequency') || '',
    aiAreas: collectCheckedValues('aiAreas'),
    aiAreasOther: formData.get('aiAreasOther')?.trim() || '',
    useBrainstorming: getRadioValue('useBrainstorming'),
    useTutoring: getRadioValue('useTutoring'),
    useSummarizing: getRadioValue('useSummarizing'),
    useEditing: getRadioValue('useEditing'),
    useTranslation: getRadioValue('useTranslation'),
    useFeedback: getRadioValue('useFeedback'),
    useResearch: getRadioValue('useResearch'),
    useCommunication: getRadioValue('useCommunication'),
    useFullCompletion: getRadioValue('useFullCompletion'),
    aiReasons: collectCheckedValues('aiReasons'),
    aiReasonsOther: formData.get('aiReasonsOther')?.trim() || '',
    resultExpectation: formData.get('resultExpectation') || '',
    verifyResponses: getRadioValue('verifyResponses'),
    modifyContent: getRadioValue('modifyContent'),
    understandAfterAI: getRadioValue('understandAfterAI'),
    independentFirst: getRadioValue('independentFirst'),
    relyOnAI: getRadioValue('relyOnAI'),
    reducedDeepThinking: getRadioValue('reducedDeepThinking'),
    assumeCorrect: getRadioValue('assumeCorrect'),
    submittedWithoutUnderstanding: getRadioValue('submittedWithoutUnderstanding'),
    speedVsUnderstanding: getRadioValue('speedVsUnderstanding'),
    differentGoalUsage: getRadioValue('differentGoalUsage'),
    promptConfidence: getRadioValue('promptConfidence'),
    iterativePrompting: getRadioValue('iterativePrompting'),
    improvedPerformance: getRadioValue('improvedPerformance'),
    improvedUnderstandingLongTerm: getRadioValue('improvedUnderstandingLongTerm'),
    policyClarity: getRadioValue('policyClarity'),
    personalBoundaryConfidence: getRadioValue('personalBoundaryConfidence'),
    deadlineScenario: formData.get('deadlineScenario') || '',
    firstHelpSource: formData.get('firstHelpSource') || '',
    firstHelpSourceOther: formData.get('firstHelpSourceOther')?.trim() || '',
    ethicalBoundary: formData.get('ethicalBoundary')?.trim() || '',
    otherImpact: formData.get('otherImpact')?.trim() || '',
    consent: formData.get('consent') === 'on'
  };
}

function updateProgress() {
  const requiredFields = Array.from(surveyForm.querySelectorAll('[required]'));
  let completedNonRadio = 0;

  requiredFields.forEach((field) => {
    if (field.type === 'radio') return;

    if (field.type === 'checkbox') {
      if (field.checked) {
        completedNonRadio += 1;
      }
      return;
    }

    if (field.value && field.value.toString().trim()) {
      completedNonRadio += 1;
    }
  });

  const radioNames = new Set(
    requiredFields.filter((field) => field.type === 'radio').map((field) => field.name)
  );
  let completedRadioGroups = 0;
  radioNames.forEach((name) => {
    if (document.querySelector(`input[name="${name}"]:checked`)) {
      completedRadioGroups += 1;
    }
  });

  const checkboxGroups = new Set(
    Array.from(document.querySelectorAll('input[required-group]')).map((input) => input.getAttribute('required-group'))
  );
  let completedCheckboxGroups = 0;
  checkboxGroups.forEach((groupName) => {
    if (document.querySelector(`input[name="${groupName}"]:checked`)) {
      completedCheckboxGroups += 1;
    }
  });

  const totalUnits = requiredFields.filter((field) => field.type !== 'radio').length + radioNames.size + checkboxGroups.size;
  const completedUnits = completedNonRadio + completedRadioGroups + completedCheckboxGroups;
  const pct = Math.max(0, Math.min(100, Math.round((completedUnits / totalUnits) * 100)));

  progressFill.style.width = `${pct}%`;
  progressText.textContent = `${pct}% complete`;
}

async function submitSurvey(event) {
  event.preventDefault();

  if (!validateCheckboxGroupRequirements()) {
    setMessage(formMessage, 'Please complete each required checkbox question before submitting.', 'warning');
    return;
  }

  const scriptUrl = APPS_SCRIPT_URL.trim();
  if (!scriptUrl || scriptUrl === 'PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE') {
    setMessage(formMessage, 'Add your Apps Script Web App URL to app.js before publishing the site.', 'warning');
    return;
  }

  if (!surveyForm.reportValidity()) {
    setMessage(formMessage, 'Please complete all required questions.', 'warning');
    return;
  }

  const payload = buildPayload();
  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting...';
  setMessage(formMessage, 'Sending response to Google Sheets...', '');

  try {
    await fetch(scriptUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload)
    });

    surveyForm.reset();
    updateProgress();
    setMessage(formMessage, 'Survey submitted. Open your Google Sheet to confirm that a new row was added.', 'success');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (error) {
    console.error(error);
    setMessage(formMessage, 'Submission failed. Double-check the Apps Script deployment, permissions, and embedded URL.', 'warning');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit Survey';
  }
}

surveyForm.addEventListener('input', updateProgress);
surveyForm.addEventListener('change', updateProgress);
surveyForm.addEventListener('submit', submitSurvey);
updateProgress();
