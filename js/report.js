/* =========================================================================
   REPORT.JS — powers the "Report an item" form
   ========================================================================= */

let uploadedImage = null; // base64 data URL, or null

function selectType(type){
  document.querySelectorAll('.type-opt').forEach(opt => opt.classList.remove('active'));
  const target = type === 'lost' ? document.getElementById('optLost') : document.getElementById('optFound');
  target.classList.add('active');
  target.querySelector('input').checked = true;
  clearFieldError('type');
}

function initTypeToggle(){
  document.getElementById('optLost').addEventListener('click', () => selectType('lost'));
  document.getElementById('optFound').addEventListener('click', () => selectType('found'));

  const preset = getQueryParam('type');
  if(preset === 'lost' || preset === 'found') selectType(preset);
}

function initDropzone(){
  const dz = document.getElementById('dropzone');
  const input = document.getElementById('fileInput');
  const previewWrap = document.getElementById('previewWrap');

  dz.addEventListener('click', () => input.click());
  dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('drag'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('drag'));
  dz.addEventListener('drop', (e) => {
    e.preventDefault();
    dz.classList.remove('drag');
    if(e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  });
  input.addEventListener('change', (e) => {
    if(e.target.files[0]) handleFile(e.target.files[0]);
  });

  function handleFile(file){
    if(!file.type.startsWith('image/')){
      showToast('Please upload an image file.', 'error');
      return;
    }
    if(file.size > 4 * 1024 * 1024){
      showToast('Image is too large — please use one under 4MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = (evt) => {
      uploadedImage = evt.target.result;
      previewWrap.innerHTML = `
        <div class="dz-preview">
          <img src="${uploadedImage}" alt="Preview">
          <button type="button" id="removeImage" aria-label="Remove image">✕</button>
        </div>`;
      document.getElementById('removeImage').addEventListener('click', () => {
        uploadedImage = null;
        previewWrap.innerHTML = '';
        input.value = '';
      });
    };
    reader.readAsDataURL(file);
  }
}

function prefillFromProfile(){
  const profile = DB.getProfile();
  if(!profile) return;
  document.getElementById('contactName').value = profile.name || '';
  document.getElementById('contactEmail').value = profile.email || '';
  document.getElementById('contactPhone').value = profile.phone || '';
}

function capitalize(s){ return s.charAt(0).toUpperCase() + s.slice(1); }

function clearFieldError(name){
  const errEl = document.getElementById(`err${capitalize(name)}`);
  if(errEl) errEl.style.display = 'none';
  const inputEl = document.getElementById(name);
  if(inputEl) inputEl.closest('.field')?.classList.remove('error');
}

/* Toggles the visible error message + red outline for one field.
   The "type" field is special-cased since it lives in a .type-toggle
   wrapper rather than a single input. */
function toggleFieldError(field, hasError){
  const errEl = document.getElementById(field === 'type' ? 'errType' : `err${capitalize(field)}`);
  if(errEl) errEl.style.display = hasError ? 'block' : 'none';
  if(field === 'type') return;
  const inputEl = document.getElementById(field);
  if(inputEl) inputEl.closest('.field')?.classList.toggle('error', hasError);
}

function validateForm(data){
  let valid = true;
  const checks = [
    ['type', !!data.type],
    ['title', data.title.trim().length >= 3],
    ['category', !!data.category],
    ['date', !!data.date],
    ['location', data.location.trim().length >= 2],
    ['description', data.description.trim().length >= 10],
    ['contactName', data.contactName.trim().length >= 2],
    ['contactEmail', isValidEmail(data.contactEmail)]
  ];
  checks.forEach(([field, ok]) => {
    toggleFieldError(field, !ok);
    if(!ok) valid = false;
  });
  return valid;
}

function initFormSubmit(){
  const form = document.getElementById('reportForm');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const data = {
      type: form.querySelector('input[name="type"]:checked')?.value || '',
      title: document.getElementById('title').value,
      category: document.getElementById('category').value,
      date: document.getElementById('date').value,
      location: document.getElementById('location').value,
      description: document.getElementById('description').value,
      contactName: document.getElementById('contactName').value,
      contactEmail: document.getElementById('contactEmail').value,
      contactPhone: document.getElementById('contactPhone').value
    };

    if(!validateForm(data)){
      showToast('Please fix the highlighted fields.', 'error');
      return;
    }

    const submitBtn = document.getElementById('submitBtn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Posting...';

    const newItem = {
      id: makeId(),
      type: data.type,
      title: data.title.trim(),
      category: data.category,
      description: data.description.trim(),
      location: data.location.trim(),
      date: data.date,
      contactName: data.contactName.trim(),
      contactEmail: data.contactEmail.trim(),
      contactPhone: data.contactPhone.trim(),
      image: uploadedImage,
      status: 'open',
      postedAt: new Date().toISOString()
    };

    // Save the reporter's identity locally so "My Reports" can find their posts later
    DB.saveProfile({ name: data.contactName.trim(), email: data.contactEmail.trim(), phone: data.contactPhone.trim() });

    try{
      await DB.addItem(newItem);
      sessionStorage.setItem('clf_last_action', 'posted');
      window.location.href = `item.html?id=${newItem.id}`;
    }catch(err){
      console.error(err);
      showToast('Could not post your item — check your connection and try again.', 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Post to the board';
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initTypeToggle();
  initDropzone();
  prefillFromProfile();
  initFormSubmit();
  // default the date input to today for convenience
  const dateInput = document.getElementById('date');
  if(dateInput && !dateInput.value) dateInput.value = new Date().toISOString().slice(0,10);
});
