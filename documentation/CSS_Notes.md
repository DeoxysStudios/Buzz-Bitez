# CSS Notes
### By: Krithika Marepalli

### What is CSS?
CSS = Cascading Style Sheets. It controls how the HTML looks, like the fonts, spacing, and layout.

A CSS rule has a selector (what you are styling) and declarations (how to style it).

EX.
```
h1{
    color: navy;

    font-size: 2rem;
}
```
"Cascading means that when rules conflict, the browser decides usinf order and specifity.

HTML is the struture, CSS is the looks and aesthetics,and JavaScript is the behavior.

### Setup

Browser: any modern browser has it built in DevTools (F12). That is the main CSS tool

Code editors: install VSCode

VSCode Extenstion: "Live Server: refreshes the page automatically each time you save.

Nothing else is needed.

### Opening Project Folder
Same thing as the others. 

Open the terminal (Terminal on Mac, Git Bash or PowerShell on Windows, or Terminal -> New Terminal in VSCode), and then you can move in where you keep the projects.

Different Commands:

pwd - where are you

cd /enter/your/path - enter your path to your project folder (ex. /mnt/c/Users/krith/Dropbox/CAOS/Labs/lab11)

ls - what is in the folder

code . - open this folder in VSCode

Then link the stylesheet inside of the HTML code:

EX. 

```
<head> 
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>CSS practice</title>
  <link rel="stylesheet" href="style.css">
</head>
```
### How to add CSS
|Method|Example|When to Use it|
|:---:|:---:|:---:|
|External File|```<link rel="stylesheet" href="style.css">```|The default: one file styles the whole site|
|Internal| A ```<style>``` block inside of ```<head>```|Quick tests on one page|
|Inline|```<p style="color: red;"> ```|Very Rarely, It is hard to maintain and overrides other rules|
