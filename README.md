# Forma

A four-function calculator and live unit converter for Web Programming, Scenario A. This is a static site made with semantic HTML, CSS Grid and Flexbox, and plain JavaScript. There are no libraries, build steps or remote APIs.

## Run

Open `index.html` in a browser. You can also use VS Code Live Server or run `python3 -m http.server 8088 --bind 127.0.0.1` inside this folder and visit [Forma](http://127.0.0.1:8088/).

## Try it

- Enter `0.1 + 0.2` and press Enter. The display rounds the result to 0.3. The next digit starts a new calculation.
- Use the buttons or type digits and `+ - * /`. Press Backspace to delete, Esc or C to reset, % to divide by 100 and F9 to change sign. The keyboard icon lists the shortcuts.
- Select a receipt entry to recall the result. Reload to check history and theme persistence. Clear asks for confirmation before erasing the receipt.
- Open Converter. Try 2.54 cm, 1 kg or -40 °C. Switch direction with the arrow button or select a reference value. Invalid input gets an inline warning.
- Currency uses fixed **classroom examples** of 1 EGP = 0.02 USD = 0.019 EUR. Over HTTP, `fetch` reads `rates.json`. Direct file access and offline use fall back to the same constants in `script.js`.

## Files

`index.html` contains the controls, `style.css` defines both themes and layouts, and `script.js` handles input, arithmetic, conversions and local storage. History and the theme are private to the browser profile and origin. Opening the file and opening a localhost address may give separate histories.

The logo, receipt illustration and Forma LCD display font were created for this app. DM Sans is bundled with its SIL Open Font License in `fonts/`.
