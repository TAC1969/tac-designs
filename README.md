# TAC Designs

TAC Designs prepares artwork and lettering for embroidery. It previews placement on shirts, hats, towels, and bags, remembers the Ricoma EM-1010's ten spool colors, and exports Ricoma-readable DST files.

## Download and open

Choose your computer's download on the [TAC Designs Releases page](https://github.com/TAC1969/tac-designs/releases/latest). Extract the entire download and keep its files together. The packages include Node.js and ZigZag.

| Computer | Open after extracting |
| --- | --- |
| Mac with Apple Silicon or Intel, macOS 13.5+ | Double-click **Start TAC Designs.command**. |
| Windows 10 or 11, Intel or AMD 64-bit | Double-click **Start TAC Designs.cmd**. |
| Linux, Intel or AMD 64-bit, glibc 2.35+ | In the extracted folder, run `./start-tac-designs.sh` in a terminal. |

TAC Designs opens in your default browser. If the browser does not open, visit `http://127.0.0.1:41783/` while the launcher window is running. Keep that window open while you work.

1. Enter the thread colors loaded in the ten spool positions. Select **Continue to Design**.
2. Add a picture or lettering, choose your item and hoop, and drag the artwork into position.
3. Use **Thread effects** to add highlight and shadow colors or underlay for raised satin lettering. **3D preview** adds on-screen lighting. Foam puff embroidery uses a separate digitizing workflow.
4. Choose **Save to Computer** for a DST and check the listed needle order.

## Send to a Ricoma EM-1010

1. Connect the computer and Ricoma by Ethernet. Find the private IPv4 address on the machine's panel.
2. In the app folder, copy `ricoma.example.json` to `ricoma.local.json`. Edit `address` to match the panel. If the computer uses a dedicated Ethernet interface, you can put its private IPv4 address in `wiredAddress`. The corresponding environment variables are `TAC_RICOMA_IP` and `TAC_WIRED_IP`.
3. Choose **Save to Machine**. Find the displayed file name on the Ricoma under **File → Machine**. Assign the needle order, run **Trace**, and start at the machine. Make a scrap test before stitching on the finished item.

## Run from source

Install [Node.js](https://nodejs.org/) 20 or later and the [ZigZag command-line tool](https://github.com/simpsoka/zigzag/releases/tag/v0.1.19). On a Mac, TAC Designs can use ZigZag installed in Applications. On Windows, use `zigzag-cli.exe` on PATH. On Linux, use `zigzag` on PATH. On any platform, set `ZIGZAG_BIN` to the full path of the executable if it is installed elsewhere. Run `node launch.cjs` from the project folder.

## Local data

Pictures are processed on your computer. The helper listens on loopback, and spool settings stay in the browser. Keep your machine address, stitch files, and personal artwork on your computer.

## Credits

- [ZigZag 0.1.19](https://github.com/simpsoka/zigzag/releases/tag/v0.1.19) provides the digitizing engine under Apache 2.0.
- [Node.js 24.23.0](https://nodejs.org/dist/v24.23.0/) runs the local helper. The packages include the upstream licenses and notices for Node.js and ZigZag.
- The Ricoma Ethernet file framing was checked against the published [ChromaTransferWeb protocol reference](https://github.com/LeineLab/ChromaTransferWeb).
- The [Ricoma EM-1010 manual](https://sewingworx.co.nz/wp-content/uploads/Ricoma_EM-1010_Instruction_Manual.pdf#page=22) documents the spool numbering.
