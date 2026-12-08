Welcome to the React version! 

This is currently the most up to date version of this project.

Some features I wanted to explain. 

The game continues to gather resources even when you close the screen. Try it out for yourself. You'll see a small window appear with whatever progress you made whenever you decide to return. It is capped to 8 hours for balancing purposes.

At the moment your save state is saved into local storage. If you would like to see where it resides (Chrome) F12 (Dev Tools) > Application (if you don't see application press >> and locate it on the drop down menu), and you will see the unique key for your save file.

You can set the XP curve yourself in the balance.js section. The math for the XP rates are similar to OSRS, by default the curve is 0.1, but if you really want the OSRS experience you can change the value to 1 and experience around 10,000 hours of gameplay. Feel free to even find a comfortable range between 0.1 - 1.

RUN INSTRUCTIONS
If you are running this locally from your machine, make sure to target the reactVersion folder with the terminal of your choice, and run "npm run dev" otherwise it is hosted on Netlify.