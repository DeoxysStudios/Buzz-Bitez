# GitHub Notes
### By: Krithika Marepalli
### Last Updated: 12/04/2026

### Inital Steps
First you must create a GitHub account.
Then install Git and link your account

(I use my email because I find it easier)
- git config --global user.email "enter your email here"
- git config --global user.name "your name"

Then you clone the repository you wish to work on to your computer
- git clone <"url">

Then you start one locally
- git init

### In Folder Commands
pwd - shows which folder you are in  

ls - lists all the files and folders in the folder you are in  

cd folder_name - goes into a prexisting folder that is inside the folder you are currently in  

cd.. goes up one level  

cd ~ goes to the home folder  


cd /full/path/to/folder - will jump straight to a folder by its full path (ex. my cs homework folder path: /mnt/c/Users/krith/Dropbox/CAOS/Labs/lab11)   

mkdir folder-name - this creates a new folder  

clear - clears the terminal  

git status - checks and confirms that it is a Git Repo  


### Daily Use Commands

git add "file"  - add a file

git commit -m "message" - give a little reason as to why you are commiting something

git push - upload commits to github

git pull - downlad and merge others changes

### My Daily Commands + How to make a Pull Request

These are the commands I've used today:  

git clone pull origin main   - to get my local repo up to date with the git repo  

git status - to check which branch I am in  

git checkout -b add-poster - checkout takes me out of my current branch, -b creates a new branch named add-poster  

cd documentation - I was in the wrong folder so I went into the folder my work was saved into 

git add Project_Poster_12.01.md - I added my file to the branch  

git commit -m "Adding the Project Poster F26" - I wrote down what this commit was for  

git push  -u origin add-poster -  I pused what was in add-poster to the Git  


Then, I went to the Repo on GitHub:  

I went to the Pull Requests tab, then clicked create new Pull Request.   

There are 2 dropdown menus. One that says base: main. This one should stay as main as you will be merging into main.  

The other one says compare:main, click the dropdown menu and find the branch that you created. In my case, it was add-poster.  

After this you click on what pops up and add a Pull Request Summary. Then you can click create Pull Request. 

Then go back to the Pull Requests tab. If you are uploading code, let someone know that you have a PR that needs to be reviewed. 

They will review it and merge it into the main branch. If it is just something like notes, then you can click into the Pull Request and merge it to main yourself. 




