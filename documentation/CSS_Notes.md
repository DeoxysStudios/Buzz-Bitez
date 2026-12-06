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
EX. 
```
* {
    box-sizing: border-box; //width includes padding and border
}

.card{
    width = 300px;
    padding: 16px;
    border : 1px solid #ccc;
    margin: 0 auto; // centers a block that has a set width
}
```
margin: 10px 20px; means 10px top and bottom and 20px left and right

Four values  (margin: 1px 2px 3 px 4px;) go clockwise from the top (top, right, bottom, left)

Vertical margins between neighboring blocks can "collapse" into the larger ones.

### Units and Colors

|Unit|Meaning|
|:---:|:---:|
|px|Fixed pixels|
|rem|Relative to the root font size (16px by deafault)|
|em|Relative to the element's own font size|
|%|Percentage of the parent|
|vw/vh|Percentage of the viewport's width/height|

Colors can be written as a name (tomato), hex (#ff6347), rgb(255 99 71), or hsl (9 100% 64%). Add transparency with a slash
rgb(0 0 0 / 50%)

### Text and Fonts
EX.

```
body{
    font-family: system-ui, Arial, sans-serif;
    font-size: 1rem;
    line-height: 1.5;
    color: #222;
}
h1 {
    text-align: center;
    font-weight: 700;
}
a { 
    text-decoration: none;
}
```
To use a web font like one from Google Fonts, paste the ```<link>``` tag they give into ```<head>```, then use the font's name in font-family.

### Layout

display controls how an element behaves: block (full width, start a new line), inline (flows with text, ignores width and height), inline-block, and none(hides it)

Flexbox lays items out in a row or a column:
EX. 

```
.row{
    display: flex;
    gap: 16px;
    justify-content: space-between; // along the main text axis
    align-items: center; // across it
    flex-wrap: wrap;
}
```

Grid lays items out in rows and columns:
EX.

```
.grid{
    display: grid;
    grid-template-columns: repeat(1, 1fr);
    gap: 16px;
}
```

position sets how an element is placed:

|Value|Behavior|
|:---:|:---:|
|static|The default, normal flow|
|relative|Offsets from its normal spot, and anchors absolute children|
|absolute|Placed Relative to the nearest position ancestor|
|fixed|Stays in the same spot on screen while scrolling|
|sticky|Scrolls normally, then sticks at the threshold|

To center something both ways, use display: flex; justify-content: center; align-items: center; on its parent

### Responsive Design

First makesure the viewport tag from section 3 is in your HTML. Then:
EX. 

```
img{
    max-width: 100%;
    height: auto;
}

@media (max-width: 600px){
    .grid{
        grid-template-columns: 1fr;
    }
}
```
A media query applies its rules only when the condition is true. Many people design for phones first and add min-width queries for larger screens.

### Hover effects, Transitions, and animations
 EX.

```
.btn{
    background: royalblue;
    transiton: background 0.2s ease;
}

.btn:hover{
    background: navy;
}

@keyframes fade-in{
    from {opacity: 0;}
    to {opacity: 1;}
}

.box{
    animation: fade-in 0.5s ease;
}
```

### CSS Variables
Variables keep colors and size in one place.

EX.
```
:root {
    --brand: #3b82f6;
    --space: 16px;
}

.btn{
    background: var(--brand);
    padding: var(--space);
}
```
### Debugging with DevTools

Right-click an element and choose Inspect. The Styles panel lists every rule that applies; crossed-out lines were overridden.

Tick or untick a declaration, or edit a value, to test ideas live. These changes vanish on refresh, so copy good ones back into your file.

Hover an element in the Elements panel to see its box model highlighted on the page.

To see where boxers sit, temporarity add outline: 1px solid red;

### Common Mistakes
|Problem|What to check|
|:---:|:---:|
|Styles don't apply at all| The ```<link>``` path is right, and the file is saved|
|One rule is ignored|Spelling of the class anme, and whether DevTools shows it crossed out by a more specific rule|
|Everything after a ryle breaks|A missing ```;``` or ```}```|
|Using a ```.``` and ```#``` background|```.``` is for classes, ```#``` is for ids|
|```width: 100``` does nothing |Values need units, like 100px (only 0 can go without)|
|Browser shoes the old look|Hard Refresh: Ctrl+Shift+R|

### Cheat Sheet
|Goal|CSS|
|:---:|:---:|
|Center text|```text-align: center;|
|Center a block horizontally|```margin: 0 auto;``` (needs a width) |
|Center with flexbox|```display: flex; justify-content: center; align-items: center;```|
|Space between flex or grid items|```gap: 16px;```|
|Rounded Corners|```border-radius: 8px;```|
|Drop Shadow|```box-shadow: 0 2px 8px rgb( 0 0 0 / 20%);```|
|Hide an Element|```display: none;```|
|Responsive Images|```max-width: 100%; height: auto;```|
|Change color on Hover|```a:hover {color: tomato;}```|