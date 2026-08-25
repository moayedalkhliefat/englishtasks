# 📚 ENGLISH TASK

**An online platform for submitting English assignments — built for middle-school students and teachers.**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat&logo=supabase&logoColor=white)

---

## ✨ Features

### For Students
- 📤 Submit English assignments with file upload
- 🔍 Check submission status without an account
- 📝 View marks and teacher feedback
- 🔄 Resubmit when requested by teacher
- ⏰ See submission deadlines

### For Teachers
- 📊 Dashboard with statistics (total, reviewed, pending, average mark)
- 🔍 Search and filter submissions by name, grade, section, status
- 📝 Review submissions: give marks (0–100) and written feedback
- 👁️ Preview files (PDF, images) directly in the browser
- ⬇️ Download student files
- 🔄 Request resubmission
- 🗑️ Delete submissions
- ⏰ Set and change submission deadlines
- 👩‍🏫 Edit teacher profile name

---

## 📁 Project Structure

```
englishtasks/
├── index.html              # Homepage
├── submit.html             # Student submission page
├── status.html             # Check submission status
├── login.html              # Teacher login
├── dashboard.html          # Teacher dashboard
├── css/
│   └── style.css           # Main stylesheet
├── js/
│   ├── config.js           # Configuration (Supabase keys, password)
│   ├── common.js           # Shared utilities
│   ├── submit.js           # Submission logic
│   ├── status.js           # Status check logic
│   └── dashboard.js        # Dashboard logic
├── supabase-setup.sql      # Database setup SQL
└── README.md               # This file
```

---

## 🚀 Setup Instructions

### Step 1: Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Click **"New Project"**
3. Choose a name (e.g., `english-task`) and a strong database password
4. Select a region close to your users
5. Wait for the project to be created (~2 minutes)

### Step 2: Set Up the Database

1. In your Supabase dashboard, go to **SQL Editor** (left sidebar)
2. Click **"New Query"**
3. Copy the entire contents of `supabase-setup.sql` and paste it
4. Click **"Run"** to execute

### Step 3: Create the Storage Bucket

1. In your Supabase dashboard, go to **Storage** (left sidebar)
2. Click **"New Bucket"**
3. Enter the name: `student-files`
4. **Toggle "Public bucket" to ON** ✅
5. Click **"Create bucket"**

### Step 4: Configure the Website

1. Open `js/config.js` in a text editor
2. Replace the following values:

```javascript
// Replace with your Supabase project URL
const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';

// Replace with your Supabase Anon Key
const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY_HERE';

// Change to a strong password
const TEACHER_PASSWORD = 'your_secure_password_here';
```

**Where to find your credentials:**
- In Supabase Dashboard → **Settings** → **API**
- **Project URL**: Copy the "Project URL"
- **Anon Key**: Copy the "anon public" key (NOT the service_role key!)

### Step 5: Deploy to GitHub Pages

1. Push all files to your GitHub repository
2. Go to your repository on GitHub
3. Click **Settings** → **Pages**
4. Under **Source**, select **"Deploy from a branch"**
5. Select **main** branch and **/ (root)** folder
6. Click **Save**
7. Your site will be available at: `https://YOUR_USERNAME.github.io/REPO_NAME/`

---

## 🔐 Security Notes

### Important Security Practices

1. **Never use the `service_role` key in frontend code.** Only use the `anon` key.
2. **Row Level Security (RLS)** is enabled by the SQL setup script.
3. **Students can only see their own data** — the status check requires matching name, grade, section, AND submission ID.
4. **Teacher dashboard is password-protected** — the password is stored in `config.js` and checked via `sessionStorage`.
5. **For production use**, consider:
   - Using Supabase Auth for the teacher
   - Adding rate limiting
   - Using server-side functions for sensitive operations

### What's Safe in Frontend Code

| Item | Safe? | Notes |
|------|-------|-------|
| Supabase URL | ✅ Yes | Public project URL |
| Anon Key | ✅ Yes | Designed for frontend use with RLS |
| Service Role Key | ❌ NEVER | Full admin access — server only |
| Teacher Password | ⚠️ Basic | For simple protection; use Auth for production |

---

## ⏰ Changing the Submission Deadline

1. Log in to the Teacher Dashboard
2. Find the **"Submission Deadline"** section at the top
3. Click **"Change Deadline"**
4. Select the new date and time
5. Click **"Save Deadline"**

The new deadline will immediately appear on the student submission page.

---

## 👩‍🏫 Changing the Teacher Name

1. Log in to the Teacher Dashboard
2. Click on the **teacher profile** in the top-right corner
3. Enter the new teacher name
4. Click **"Save"**

---

## 📱 Responsive Design

The website is fully responsive and works on:
- 📱 iPhones and Android phones
- 📱 iPads and Android tablets
- 💻 Windows laptops
- 💻 MacBooks
- 💻 Chromebooks
- 🖥️ Desktop computers

On small screens, the dashboard table automatically converts to easy-to-read cards.

---

## 🎨 Design Features

- Modern, colorful, and friendly interface
- Smooth animations and transitions
- Rounded buttons and cards
- Educational icons and emojis
- Clean typography (Poppins font)
- White background with colorful accents
- Professional yet fun for middle-school students

---

## 📋 Workflow

### Student Workflow
1. Open the website → See the homepage with deadline
2. Click **"Submit My Work"**
3. Enter name, grade, and section
4. Upload the assignment file
5. Review information
6. Click **"Submit Task"**
7. Receive a **Submission ID** (save it!)
8. Later, go to **"Check My Submission"**
9. Enter details + Submission ID to see status, mark, and feedback

### Teacher Workflow
1. Click **"Teacher"** on the homepage
2. Enter the teacher password
3. View the dashboard with statistics
4. Use filters to find specific submissions
5. Click **📝 Review** to open a submission
6. Enter a mark (0–100) and written feedback
7. Choose status: **Reviewed** or **Needs Resubmission**
8. Save the review
9. Student can then see their mark and feedback

---

## 🛠️ Technologies Used

- **HTML5** — Semantic markup
- **CSS3** — Modern styling with CSS Grid, Flexbox, custom properties
- **JavaScript (ES6+)** — Client-side logic
- **Supabase** — Backend-as-a-Service (PostgreSQL + Storage + API)
- **Google Fonts (Poppins)** — Typography
- **GitHub Pages** — Hosting

---

## 📄 License

This project is created for educational use.

---

**Built with ❤️ for students and teachers**
