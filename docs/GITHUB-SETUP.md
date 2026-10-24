# Put this project on GitHub

Target repository: **Sima-Agencies/Sima-App**. Suggested description: **Branded creation tools and project workspaces for SMMEs, by Sima.**

## Upload in the browser

1. Extract the delivery ZIP.
2. Create a private, empty GitHub repository. Leave README, license and .gitignore creation unchecked because this folder supplies the project files.
3. Choose **uploading an existing file** and upload the contents of the extracted project folder. Include hidden files such as .github, .openai, .gitignore and .nvmrc. If your file picker hides these, use Git instead.
4. Commit the upload. Under Actions, review the Source checks result.

## Push with Git

Open a terminal inside the extracted project folder. The remote below points to Sima-Agencies/Sima-App. Do not paste a password or token into the remote URL.

```sh
git init -b main
git add .
git commit -m "Initial Sima Business Hub source"
git remote add origin https://github.com/Sima-Agencies/Sima-App.git
git push -u origin main
```

Use GitHub's normal credential manager or browser sign-in when prompted. The delivery archive has no inherited Git history or credentials. For an existing checkout, use git pull and a normal commit rather than repeating the initial setup.

