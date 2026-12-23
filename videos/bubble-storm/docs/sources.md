# Sources

- **Vortices on a soap bubble and tropical cyclones.** T. Meuel, Y. L. Xiong, P. Fischer, C. H. Bruneau, M. Bessafi, H. Kellay,
  "Intensity of vortices: from soap bubbles to hurricanes", Scientific Reports 3, 3455 (2013), read in full at
  https://pmc.ncbi.nlm.nih.gov/articles/PMC3861805/ (doi:10.1038/srep03455).
  Supports: single vortices grown on a 12 cm half bubble heated from below; the maximum speed "is directly related to the rate of
  change of the velocity during the intensification period" ("the faster one grew, the stronger it got"); bubble vortices, simulations and
  tropical cyclones follow one curve once scaled; "an analysis of 171 TCs in the Atlantic and the Pacific basins".
  Caveats (in the report): the fit "works reasonably well"; a bubble's vortices are nearly two-dimensional and a hurricane's
  are not, so the authors do not claim the same mechanism, only that intensification "may have generic features". The
  CNRS press summary (https://phys.org/news/2014-01-soap-cyclone-intensity.html) says "approximately 150" and speaks of prediction; the
  script follows the paper.
- **Storms swallowing each other.** Vortices turning the same way merge in two-dimensional flow, and do so in the simulation on
  screen; the paper itself describes plumes merging into the vortex.
- **Colour is thickness.** Computed: reflectance of a water film (n = 1.333) in air by Airy's formula over 390-720 nm, seen by the CIE 1931
  observer (engine/sim/film.py). At normal incidence: about 100 nm silver-white, 130-160 nm gold, 200 nm magenta-violet, 240-270 nm blue, under
  30 nm black (it returns less than 1.5 % of the light). Background: https://en.wikipedia.org/wiki/Soap_film
- **Black film.** Common black films are tens of nanometres thick, Newton black films a few: https://en.wikipedia.org/wiki/Soap_film
- **The hole's speed.** Taylor and Culick: sqrt(2 x surface tension / (density x thickness)), about 10 m/s and more for films this thin:
  https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/cracks-in-bursting-soap-films/A652601EFC45BDBD478A467BEB242273
- **Hurricane Florence from the space station.** NASA, public domain (media/credits.json).
