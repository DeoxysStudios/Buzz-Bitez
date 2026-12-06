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

### Selectors

p { } - every ```<p>```

.card { } - elementd with class="card"

#header{ } - the element with id ="header"

nav a { } - any ```<a>``` inside of ```<nav>```

ul > li{ } - only direct children

h1, h2 { } - both at once

a:hover { } - pseudo class: mouse is over it (hovering)

li:first-child { } - first item in its parent

p::first-line { } - pseudo element

input[```type='text'```] { } - attrubute selector

Classes can be reused on many elements, and id should only appear once per page

Style with classes most of the time, they are flexible and easy to override

### The Cascade and Specificty
If 2 rules set the same property on the same element, the more specific selector "wins". If they tie, then the later rule wins.

Strength from strongest to weakest: (strongest)inline style, id, class/attribute, psuedo-class, element(weakest)

Some properties like color and font-family, are inheritied from the parent element

### The Box Model
Every element is a box made of content, then padding, then border, then margin

```
* {
    box-sizing: border-box; //width includes padding and border
}

.card{
    width = 300px;
    padding: 16px;
    border : 1px solid #colorcode;
    margin: 0 auto; // centers a block that has a set width
}
```
margin: 10px 20px; means 10px top and bottom and 20px left and right

Four values  (margin: 1px 2px 3 px 4px;) go clockwise from the top (top, right, bottom, left)

Vertical margins between neighboring blocks can "collapse" into the larger ones.
