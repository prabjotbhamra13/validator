const express = require('express');
const multer = require('multer');
const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');

const app = express();
const upload = multer({ dest: 'uploads/' });

app.use(express.static('public'));

// Phone validation based on country
function validatePhone(phone, country) {
  const rules = {
    'IN': 10,  // India
    'SG': 8,   // Singapore
  };
  const digits = String(phone).replace(/\D/g, '');
  const required = rules[country] || 10;
  return digits.length === required;
}

// Date validation
function validateDate(dateStr) {
  const date = new Date(dateStr);
  return !isNaN(date.getTime()) && dateStr !== '';
}

// Main validation endpoint
app.post('/validate', upload.single('file'), (req, res) => {
  const results = [];
  const errors = [];
  const cleaned = [];

  fs.createReadStream(req.file.path)
    .pipe(csv())
    .on('data', (row) => {
      results.push(row);
      const rowErrors = [];

      // Phone validation
      const country = row['country'] || row['Country'] || 'IN';
      const phone = row['phone'] || row['Phone'] || row['phone_number'] || '';
      if (!validatePhone(phone, country)) {
        rowErrors.push(`Invalid phone: ${phone}`);
      }

      // Date validation
      const date = row['date'] || row['Date'] || row['order_date'] || '';
      if (date && !validateDate(date)) {
        rowErrors.push(`Invalid date: ${date}`);
      }

      // Empty field check
      Object.keys(row).forEach(key => {
        if (!row[key] || row[key].trim() === '') {
          rowErrors.push(`Empty field: ${key}`);
        }
      });

      if (rowErrors.length === 0) {
        cleaned.push(row);
      } else {
        errors.push({ row, errors: rowErrors });
      }
    })
    .on('end', () => {
      // Save cleaned file
      const cleanedPath = `uploads/cleaned_${Date.now()}.csv`;
      if (cleaned.length > 0) {
        const headers = Object.keys(cleaned[0]).join(',');
        const rows = cleaned.map(r => Object.values(r).join(','));
        fs.writeFileSync(cleanedPath, [headers, ...rows].join('\n'));
      }

      res.json({
        total: results.length,
        valid: cleaned.length,
        invalid: errors.length,
        errors: errors.slice(0, 10), // show first 10 errors
        cleanedFile: cleaned.length > 0 ? cleanedPath : null
      });
    });
});

// Download cleaned file
app.get('/download', (req, res) => {
  const file = req.query.file;
  res.download(path.join(__dirname, file));
});

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});