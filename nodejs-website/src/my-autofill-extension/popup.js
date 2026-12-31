// The profile is fetched on each click and handed to the open tab; the extension stores none of it.
const status = document.getElementById('status');

document.getElementById('fill').addEventListener('click', async () => {
  status.textContent = 'Reading your profile…';
  const site = document.getElementById('site').value;
  const aadhaar = document.getElementById('aadhaar').checked ? '?aadhaar=1' : '';
  try {
    const response = await fetch(`${site}/api/profile${aadhaar}`, { credentials: 'include' });
    const reply = await response.json();
    if (!response.ok) throw new Error(reply.error);
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const target = { tabId: tab.id };
    await chrome.scripting.executeScript({ target, files: ['filler.js'] });
    const [{ result }] = await chrome.scripting.executeScript({ target, func: (profile) => window.campusHelpFill(profile), args: [reply.profile] });
    status.textContent = result
      ? `Filled ${result} field(s), outlined in green. Check each one before you submit.`
      : 'No matching empty fields were found on this page.';
  } catch (error) {
    status.textContent = error instanceof SyntaxError || error instanceof TypeError
      ? 'Could not reach CampusHelp. The site may be waking up; try again in a minute.'
      : error.message;
  }
});
