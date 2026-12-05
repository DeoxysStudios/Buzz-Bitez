# JavaScript Notes
### Last Updated: 12/04/2026
### By: Krithika Marepalli

### What is it?

JavaScript (JS) is a programming language that makes web pages interactive. Clicks, Forms, Animations, Loading data. All of that uses JavaScript.  

A web page has three layers. The HTML creates the structure. The CSS (see CSS notes) makes the looks and aesthetics and the JavaScript determines the Behavior.

JavaScript runs in 2 main places. In the browser, where it controls the page. In Node.js, it runs directly on your computer with no browser. 

*JavaScript and Java are 2 different languages

### Setup
In your browser, you do not need to do any setup. Chrome, Firefox, Edge, and Safari run JS.

Code Editors: I use VS Code :)

### Opening the project folder

Open the terminal (Terminal on Mac, Git Bash or PowerShell on Windows, or Terminal -> New Terminal in VSCode), and then you can move in where you keep the projects.

Different Commands:

pwd - where are you

cd /enter/your/path - enter your path to your project folder (ex. /mnt/c/Users/krith/Dropbox/CAOS/Labs/lab11)

ls - what is in the folder

code . - open this folder in VSCode

### Variables and Data Types
Ex. const city = 'Troy'; // CANNOT be reassigned (const = constant)  

let count = 0; // can be reassigned  

count = count + 1;  


const greeting = 'Hello from ${city}'; // string -> Hello from Troy

use const by defult and use let when the value will change. Avoid var

Main tyepes: string ('text'), number (42), booleans (true, null, undefined), arrays ([1,2,3]), objects ({name: 'Kiki', age: 19})

typeof value - tells us the type of value

### Functions

Ex.

function add(a,b){

    return a+b;

}

const multiple = (a,b) => a*b; //arrow function

console.log(add(2,3)); // returns 5

console.log(multiply(2,3)); // returns 6

### Conditionals and Loops
ex.

if(score > 90){

    console.log('A');

} ekse if(score > 80){

    console.log('B');

} else{

    console.log('...')

}

for(let i =0; i < 2; i++ ){

    console.log(i);

}

for(const item of ['a','b','c']){

    console.log(item);

}

### Arrays and Objects

const nums = [1,2,3,4];

nums.push(5); // add 5 to the end

num.map(n => n*2); // [1,2,3,4,5] => [2,4,6,8,10]

num.filter(n => n%2 === 0); // [2,4] ALSO use === for equivilant comparisons not ==

nums.find(n => n>3); // 4

nums.forEach(n=>console.log(n));

const user = { name: 'Sam', age: 30 };

console.log(user.name);            // dot access

user.age = 31;                     // update a value

const { name, age } = user;        // destructuring


### Changing the Page
The DOM is the browsers live model of your HTML. JS can read it and change it

EX.

const title = document.querySelector('#title'); // finds the first element named title in the HTML

title.textContent = 'New text'; // changes the text inside that element

title.classList.add('highlight'); //adds the CSS class highlight

const li = document.createElement('li'); // creates new memory

li.textContent = 'New item'; // puts text into that new item

document.querySelector('ul').appendChild(li); //makes it appear

### Events
EX.

const btn = document.querySelector('#btn');

btn.addEventListener('click', () => {console.log('Clicked!'); });

Common Events: click, input, change, submit, keydown, mouseover

For Forms, call event.preventDefault() inside the handler to stop the page from reloading.

### Getting Internet Data

async function loadUser() {

  try {

    const res = await fetch('https://api.example.com/users/1');

    if (!res.ok) throw new Error('Request failed: ' + res.status);

    const data = await res.json();

    console.log(data);

  } catch (err) {

    console.error(err);

  }

}

loadUser();

fetch returns a promise. await pauses inside an async function untilt he promise finishes. Wrap it in try/catch so errors don't break the page. 

### Debugging

console.log(value) - prints value;

console.table(array) - shows array of objects as a table

console.error() - prints in red

Open DevTools (F12) -> Console. Each error names in the file and line number.

In the sources tab, click a line number to set breakpoint, reload, and step through the code.

debugger; in your code pauses it when DevTools is open

"X is defined" usually means a typo or an undeclared variable

"Cannot read properties of null" usually means querySelector found nothing: a wrong selector or the scriptran before the element exisited


### Common Mistakes

|Mistake|Fix|
|:---:|:---:|
|Using  =  to compare| = assigns, use === to compare|
|Script can't find an element|Add defer to the script tag or put the script at the end of <body>|
|Browser shows the old version| Hard refresh : Crtl+Shift+R|
|Reassigning a const|Declare it with let instead|
|Forgetting await|You get a promise instead of the data|
|Wrong capitalization|JS is case-sentive: myVar and myvar are different|

### Little Cheat Sheet 

console.log(x)                  - prints a value

const/let                       - declare a variable

function f(a){} / a=>a*2        - functions

arr.map/filter/find/forEach     - work with arrays

document.querySelector('.cls')  - find an element

el.textContent = 'hi'           - change text

el.classList.add('on)           - add a CSS class

el.addEventListener('click', fn)- react to an event

await fetch(url)                - get data

node script.js                  - run a file with Node