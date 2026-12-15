const $ = id => document.getElementById(id);
const get = key => localStorage.getItem(`caesarion_${key}`);
const set = (key, value) => localStorage.setItem(`caesarion_${key}`, value);

function restoreSettings() {
  $('apiUrl').value = get('apiUrl') || 'https://api.openai.com/v1';
  $('apiKey').value = get('apiKey') || '';
  $('model').value = get('model') || 'gpt-4o-mini';
}

function openSettings() {
  restoreSettings();
  $('settingsModal').style.display = 'flex';
}

function closeSettings() {
  $('settingsModal').style.display = 'none';
}

function saveSettings() {
  set('apiUrl', $('apiUrl').value.trim());
  set('apiKey', $('apiKey').value.trim());
  set('model', $('model').value.trim());
  closeSettings();
}

function showView(view) {
  const tasks = view === 'tasks';
  $('tasksViewSection').classList.toggle('active', tasks);
  $('editorViewSection').classList.toggle('active', !tasks);
  $('viewTasksBtn').classList.toggle('active', tasks);
  $('viewEditorBtn').classList.toggle('active', !tasks);
}

function appendMessage(text, className = 'agent-msg') {
  const element = document.createElement('div');
  element.className = className;
  element.textContent = text;
  $('taskFeed').appendChild(element);
}

async function runPrompt() {
  const prompt = $('taskCreatorPrompt').value.trim();
  const apiUrl = $('apiUrl').value.trim();
  const apiKey = $('apiKey').value.trim();
  const model = $('model').value.trim();

  if (!prompt) return alert('Please enter a task description.');
  if (!apiUrl || !apiKey || !model) {
    openSettings();
    return alert('Configure your API provider first.');
  }

  $('launchTaskBtn').disabled = true;
  $('taskCreatorPane').style.display = 'none';
  $('taskActivePane').style.display = 'flex';
  $('activeTaskTitle').textContent = prompt;
  $('taskFeed').replaceChildren();
  appendMessage(prompt, 'user-msg');
  appendMessage('Waiting for provider...', 'agent-msg');

  try {
    const response = await fetch(`${apiUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }]
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || `API error ${response.status}`);
    $('taskFeed').lastElementChild.textContent = data.choices?.[0]?.message?.content || 'The provider returned no text.';
  } catch (error) {
    $('taskFeed').lastElementChild.textContent = `Request failed: ${error.message}`;
  } finally {
    $('launchTaskBtn').disabled = false;
  }
}

restoreSettings();
$('viewTasksBtn').addEventListener('click', () => showView('tasks'));
$('viewEditorBtn').addEventListener('click', () => showView('editor'));
$('settingsBtn').addEventListener('click', openSettings);
$('closeSettings').addEventListener('click', closeSettings);
$('saveSettingsBtn').addEventListener('click', saveSettings);
$('launchTaskBtn').addEventListener('click', runPrompt);
$('settingsModal').addEventListener('click', event => {
  if (event.target === $('settingsModal')) closeSettings();
});
window.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeSettings();
});
