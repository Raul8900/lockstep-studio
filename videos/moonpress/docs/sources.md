# Evidence

## Apparent brightness
The choice, the questions after each turn and the explanation refer to simultaneous brightness contrast. A gray disk on a dark field can look brighter than an identical disk on a pale field. The effect depends on the viewer and the display. The illustration makes no claim about the physical Moon or a single neural mechanism.

- Pawan Sinha and colleagues, [Mechanisms Underlying Simultaneous Brightness Contrast: Early and Innate](https://web.mit.edu/sinhalab/Papers/Brightness_VR2020.pdf), Vision Research, 2020. The opening example in figure 1 illustrates the effect. Only the result informed the design.
- Anne Trafton, [Study sheds light on a classic visual illusion](https://news.mit.edu/2020/study-visual-illusion-brightness-0617), MIT News, 16 June 2020. The discussion explains the usual direction of the contrast.

## Construction and check
The two drawn moons and the joining strip use one opaque fill, sRGB #949494. They are drawn last within the dial, without shadows, grading, bloom, vignette, scrim or dither. The sky turns and retracts behind them. In the 1080 by 1920 picture the disks are centered at (324, 726) and (756, 726). Each radius is 100 pixels. Check the two interiors and the connecting span in the encoded movie using `python verify_gray.py` from the project directory. Lossy compression and display settings can affect exact values.

The illustration, animation and timed bell pattern are original. The local speech model synthesizes the narration. Neither source contributes images or audio.
