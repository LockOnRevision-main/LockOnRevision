// Verification script to check that required translations exist
const fs = require('fs');
const path = require('path');

const translationFile = path.join(__dirname, '..', 'src', 'i18n', 'locales', 'en.json');
const content = fs.readFileSync(translationFile, 'utf8');
const lines = content.split('\n');

// Check for required translations in admin_page
const adminPageStart = 738; // Line where admin_page starts
const adminPageEnd = 813; // Line where admin_page ends

let adminPageContent = '';
for (let i = adminPageStart; i <= adminPageEnd; i++) {
  adminPageContent += lines[i] + '\n';
}

const requiredKeys = [
  'description',
  'platform_overview',
  'platform_desc',
  'total_users',
  'active_today',
  'grant_access',
  'revoke_access'
];

let missingKeys = [];

requiredKeys.forEach(key => {
  if (!adminPageContent.includes(key)) {
    missingKeys.push(key);
  }
});

if (missingKeys.length > 0) {
  console.log('Missing keys in admin_page:');
  missingKeys.forEach(key => console.log(`- ${key}`));
} else {
  console.log('All required keys found in admin_page section');
}

console.log('\\nChecking for specific key values:');
console.log('description:', adminPageContent.includes('Admin description'));
console.log('platform_overview:', adminPageContent.includes('Platform overview'));
console.log('platform_desc:', adminPageContent.includes('Server-side totals across all users. Unavailable metrics show as ΓÇö.'));
console.log('total_users:', adminPageContent.includes('Total users'));
console.log('grant_access:', adminPageContent.includes('Grant Access'));
console.log('revoke_access:', adminPageContent.includes('Revoke Access'));