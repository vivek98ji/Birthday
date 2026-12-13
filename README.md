# Birthday Gift

A birthday animation inspired by the supplied video, built with Next.js, React, TypeScript, CSS, and Framer Motion.

## Add photos

Put the girl's portrait photos directly in `public/`. JPG, JPEG, PNG, WebP, GIF, and AVIF files are supported; the first six (by filename) become the heart memories. Each heart reveals its photo and a romantic quote. Restart the dev server after adding photos; Vercel refreshes the list during each build. Commit the photos to GitHub so they are included in the deployment.

## Run locally

Use Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Drag the arrow to aim and release to shoot. Hit four hearts with up to six arrows, then hit the moving heart with up to three arrows. The final heart drops, the birthday title appears, and a heart-blossom tree grows with falling heart leaves before your photo reveals beside the greeting.

## Deploy to Vercel

### Deploy from GitHub

1. Push this folder's repository to GitHub. From this folder, run:

	```bash
	git add .
	git commit -m "Build birthday heart tree animation"
	git push origin main
	```

2. Sign in at https://vercel.com and choose **Add New...** > **Project**.
3. Import the GitHub repository that contains this app (`Birthday`).
4. Keep **Framework Preset** set to **Next.js** and **Root Directory** set to `./`.
5. Leave the build and output settings at their defaults, then select **Deploy**.
6. Vercel will provide a public URL. Future pushes to `main` trigger a new deployment.

### Deploy with the Vercel CLI

From this folder, run:

```bash
npm install
npx vercel
npx vercel --prod
```

Follow the prompts to sign in and link the project. The final command creates a production deployment.