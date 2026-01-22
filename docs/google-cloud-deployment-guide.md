# NagarSeva - Google Cloud Platform Deployment Guide

## Prerequisites

1. Google Cloud Account with billing enabled
2. gcloud CLI installed
3. Node.js 18+ installed
4. Docker installed (for Cloud Run)

---

## Step 1: Create Google Cloud Project

```bash
# Login to Google Cloud
gcloud auth login

# Create new project
gcloud projects create nagarseva-app --name="NagarSeva"

# Set project as default
gcloud config set project nagarseva-app

# Enable required APIs
gcloud services enable cloudsql.googleapis.com
gcloud services enable run.googleapis.com
gcloud services enable cloudfunctions.googleapis.com
gcloud services enable storage.googleapis.com
gcloud services enable secretmanager.googleapis.com
gcloud services enable firebase.googleapis.com
```

---

## Step 2: Setup Cloud SQL (PostgreSQL)

```bash
# Create PostgreSQL instance
gcloud sql instances create nagarseva-db \
  --database-version=POSTGRES_15 \
  --tier=db-f1-micro \
  --region=asia-south1 \
  --root-password=YOUR_SECURE_PASSWORD

# Create database
gcloud sql databases create nagarseva --instance=nagarseva-db

# Create user
gcloud sql users create nagarseva_user \
  --instance=nagarseva-db \
  --password=YOUR_USER_PASSWORD
```

### Import Schema

```bash
# Connect to database
gcloud sql connect nagarseva-db --user=nagarseva_user --database=nagarseva

# Run the schema file
\i docs/complete-database-schema.sql
```

---

## Step 3: Setup Firebase Authentication

```bash
# Initialize Firebase
firebase init

# Enable authentication in Firebase Console:
# 1. Go to https://console.firebase.google.com
# 2. Select your project
# 3. Go to Authentication > Sign-in method
# 4. Enable Email/Password
```

### Update Auth Trigger Function

Create `cloud-functions/handle-new-user/index.js`:

```javascript
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

exports.handleNewUser = async (user) => {
  const client = await pool.connect();
  try {
    // Create profile
    await client.query(
      'INSERT INTO profiles (user_id, full_name) VALUES ($1, $2)',
      [user.uid, user.displayName || null]
    );
    
    // Assign default role
    await client.query(
      'INSERT INTO user_roles (user_id, role) VALUES ($1, $2)',
      [user.uid, 'user']
    );
    
    console.log(`Profile created for user: ${user.uid}`);
  } catch (error) {
    console.error('Error creating profile:', error);
  } finally {
    client.release();
  }
};
```

---

## Step 4: Deploy Cloud Functions

### 4.1 Analyze Image Function

Create `cloud-functions/analyze-image/index.js`:

```javascript
const functions = require('@google-cloud/functions-framework');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

functions.http('analyzeImage', async (req, res) => {
  // Set CORS headers
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') {
    return res.status(204).send('');
  }

  try {
    const { imageBase64 } = req.body;
    
    if (!imageBase64) {
      return res.status(400).json({ error: 'Image required' });
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    
    const prompt = `Analyze this image for civic issues in India...`;
    
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          mimeType: 'image/jpeg',
          data: imageBase64.replace(/^data:image\/\w+;base64,/, '')
        }
      }
    ]);

    const analysis = JSON.parse(result.response.text());
    
    res.json({ success: true, analysis });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});
```

Deploy:
```bash
gcloud functions deploy analyze-image \
  --runtime=nodejs18 \
  --trigger-http \
  --allow-unauthenticated \
  --region=asia-south1 \
  --set-env-vars=GEMINI_API_KEY=your-key
```

### 4.2 Get Statistics Function

Create `cloud-functions/get-statistics/index.js`:

```javascript
const functions = require('@google-cloud/functions-framework');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

functions.http('getStatistics', async (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  
  if (req.method === 'OPTIONS') {
    return res.status(204).send('');
  }

  try {
    const client = await pool.connect();
    
    const result = await client.query('SELECT * FROM complaints');
    const complaints = result.rows;
    
    const stats = {
      total: complaints.length,
      pending: complaints.filter(c => c.status === 'pending').length,
      in_progress: complaints.filter(c => c.status === 'in_progress').length,
      escalated: complaints.filter(c => c.status === 'escalated').length,
      resolved: complaints.filter(c => c.status === 'resolved').length,
      // Add more statistics...
    };
    
    client.release();
    res.json({ success: true, statistics: stats });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});
```

Deploy:
```bash
gcloud functions deploy get-statistics \
  --runtime=nodejs18 \
  --trigger-http \
  --allow-unauthenticated \
  --region=asia-south1 \
  --set-env-vars=DATABASE_URL=your-connection-string
```

---

## Step 5: Setup Cloud Storage

```bash
# Create bucket for complaint images
gsutil mb -l asia-south1 gs://nagarseva-complaints

# Make bucket public for reading
gsutil iam ch allUsers:objectViewer gs://nagarseva-complaints

# Set CORS
cat > cors.json << EOF
[
  {
    "origin": ["*"],
    "method": ["GET", "PUT", "POST"],
    "responseHeader": ["Content-Type"],
    "maxAgeSeconds": 3600
  }
]
EOF

gsutil cors set cors.json gs://nagarseva-complaints
```

---

## Step 6: Deploy Frontend (Cloud Run or Firebase Hosting)

### Option A: Firebase Hosting

```bash
# Build the app
npm run build

# Deploy to Firebase
firebase deploy --only hosting
```

### Option B: Cloud Run

Create `Dockerfile`:
```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
```

Deploy:
```bash
# Build and push
gcloud builds submit --tag gcr.io/nagarseva-app/frontend

# Deploy to Cloud Run
gcloud run deploy nagarseva-frontend \
  --image=gcr.io/nagarseva-app/frontend \
  --platform=managed \
  --region=asia-south1 \
  --allow-unauthenticated
```

---

## Step 7: Setup Secret Manager

```bash
# Store secrets
echo -n "your-database-url" | gcloud secrets create DATABASE_URL --data-file=-
echo -n "your-gemini-key" | gcloud secrets create GEMINI_API_KEY --data-file=-
echo -n "your-resend-key" | gcloud secrets create RESEND_API_KEY --data-file=-

# Grant access to Cloud Functions
gcloud secrets add-iam-policy-binding DATABASE_URL \
  --member="serviceAccount:YOUR_PROJECT_ID@appspot.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

---

## Step 8: Setup Cloud Scheduler (Auto-Escalation)

```bash
# Create scheduler job for auto-escalation
gcloud scheduler jobs create http auto-escalate-complaints \
  --schedule="0 */1 * * *" \
  --uri="https://asia-south1-nagarseva-app.cloudfunctions.net/auto-escalate" \
  --http-method=POST \
  --time-zone="Asia/Kolkata"
```

---

## Step 9: Environment Variables

Create `.env.production`:

```env
VITE_FIREBASE_API_KEY=your-firebase-api-key
VITE_FIREBASE_AUTH_DOMAIN=nagarseva-app.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=nagarseva-app
VITE_FIREBASE_STORAGE_BUCKET=nagarseva-app.appspot.com
VITE_API_BASE_URL=https://asia-south1-nagarseva-app.cloudfunctions.net
VITE_STORAGE_BUCKET=nagarseva-complaints
```

---

## Step 10: Setup Monitoring

```bash
# Enable monitoring
gcloud services enable monitoring.googleapis.com

# Create alert policy for errors
gcloud alpha monitoring policies create \
  --display-name="High Error Rate" \
  --condition-display-name="Error rate > 5%" \
  --condition-filter="resource.type=\"cloud_function\"" \
  --notification-channels=YOUR_CHANNEL_ID
```

---

## Cost Estimation (Monthly)

| Service | Estimated Cost |
|---------|----------------|
| Cloud SQL (db-f1-micro) | $10-15 |
| Cloud Functions (100K invocations) | $0-5 |
| Cloud Storage (10GB) | $0.50 |
| Cloud Run (low traffic) | $0-10 |
| Firebase Auth (free tier) | $0 |
| **Total** | **~$15-30/month** |

---

## Useful Commands

```bash
# View logs
gcloud functions logs read analyze-image --limit=50

# Check SQL status
gcloud sql instances describe nagarseva-db

# Update function
gcloud functions deploy function-name --source=./path

# Scale Cloud Run
gcloud run services update nagarseva-frontend --max-instances=10
```

---

## Troubleshooting

### Database Connection Issues
```bash
# Check connectivity
gcloud sql connect nagarseva-db --user=nagarseva_user
```

### Function Deployment Errors
```bash
# Check logs
gcloud functions logs read --limit=100

# Verify permissions
gcloud projects get-iam-policy nagarseva-app
```

### CORS Issues
- Ensure all functions return proper CORS headers
- Check Cloud Storage CORS configuration

---

## Support

For issues, check:
- [Google Cloud Documentation](https://cloud.google.com/docs)
- [Firebase Documentation](https://firebase.google.com/docs)
- [Cloud SQL PostgreSQL](https://cloud.google.com/sql/docs/postgres)
