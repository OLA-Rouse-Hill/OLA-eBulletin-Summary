// Settings of this installation. None of these are secret.
'use strict';

const CONFIG = {
  // Google sign-in: the "Client ID" from Google Cloud (see SETUP.md, step 4).
  googleClientId: '372508426493-kdqp5qcia6uvqdlpdicuhh5h5pbple6h.apps.googleusercontent.com',
  // The GitHub project with this program and the keys (public), and the one for uploads and results (private).
  codeRepo: 'OLA-Rouse-Hill/OLA-eBulletin-Summary',
  dataRepo: 'OLA-Rouse-Hill/OLA-eBulletin-Data',
  workflow: 'summarise.yml',
  publishWorkflow: 'publish.yml',
  branch: 'main',
  // Published bulletins are kept on this branch of the program project (see bulletin/index.html).
  publishedBranch: 'published',
  // The public bulletin page, and where its Back button goes when there is no previous page.
  bulletinPage: 'https://ola-rouse-hill.github.io/OLA-eBulletin-Summary/bulletin/',
  parishWebsite: 'https://www.ourladyoftheangels.org.au/',
};
