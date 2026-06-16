let cleanedFilePath = null;

async function uploadFile() {
    const fileInput = document.getElementById('csvFile');
    if (!fileInput.files[0]) {
        alert('Please select a CSV file first!');
        return;
    }

    document.getElementById('loading').style.display = 'block';
    document.getElementById('results').style.display = 'none';

    const formData = new FormData();
    formData.append('file', fileInput.files[0]);

    const response = await fetch('/validate', {
        method: 'POST',
        body: formData
    });

    const data = await response.json();
    document.getElementById('loading').style.display = 'none';
    document.getElementById('results').style.display = 'block';

    document.getElementById('total').textContent = data.total;
    document.getElementById('valid').textContent = data.valid;
    document.getElementById('invalid').textContent = data.invalid;

    const errorsList = document.getElementById('errorsList');
    if (data.errors.length > 0) {
        errorsList.innerHTML = '<strong>Sample Errors (first 10):</strong><br><br>' +
            data.errors.map(e =>
                `<div class="error-item">
                    Row: ${JSON.stringify(e.row).substring(0, 80)}...<br>
                    ⚠️ ${e.errors.join(', ')}
                </div>`
            ).join('');
    } else {
        errorsList.innerHTML = '<strong style="color:green">✅ No errors found!</strong>';
    }

    cleanedFilePath = data.cleanedFile;
    document.getElementById('downloadBtn').style.display = 
        cleanedFilePath ? 'inline-block' : 'none';
}

function downloadFile() {
    if (cleanedFilePath) {
        window.location.href = `/download?file=${cleanedFilePath}`;
    }
}