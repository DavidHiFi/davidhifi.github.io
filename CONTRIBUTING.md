# Contributing to DavidHiFi

Thanks for helping. Bug reports, ideas and pull requests are all welcome.

## Reporting a bug

[Open an issue](https://github.com/DavidHiFi/davidhifi.github.io/issues/new) and include:

- what you did, what you expected and what happened instead
- your browser and device, for example Firefox on Windows or Safari on iPhone
- a screenshot of the problem

## Suggesting a change

Open an issue that says what you would change and why. A screenshot or a mock-up helps.

## Sending a pull request

1. Fork the repo and create a branch from `main`.
2. Run the site locally with `python -m http.server 8000` and open `http://localhost:8000`.
3. Check your change at phone, tablet and desktop widths, and make sure nothing scrolls sideways.
4. Run `python .github/check-portfolio.py` to check preview files, project links and section links. Open each new preview and check it at phone and desktop widths. Keep the full picture, its description and its dimensions together. Choose the crop in CSS so the full picture still opens. Use a different picture for each project. Give retired projects a visible status with data-retired in place of data-repo.
5. Keep each pull request to one change, and say in the description how you tested it.

Keep it plain: no framework, no build step and no files loaded from other sites. Colours come from the Catppuccin Mocha variables at the top of the stylesheet.

## License

By contributing, you agree that your work is released under this repo's [MIT License](LICENSE).
