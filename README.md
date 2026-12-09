# TAC Designs

A local embroidery app for preparing artwork and lettering, checking the fit in a hoop, and saving a Ricoma DST. It shows the EM-1010’s ten-spool layout and remembers the thread labels you enter.

## Open the app on a Mac

1. Install [Node.js](https://nodejs.org/) 20 or later and the [ZigZag macOS app](https://github.com/simpsoka/zigzag/releases) in **Applications**. TAC Designs uses ZigZag’s command-line digitizer. If you keep ZigZag somewhere else, set `ZIGZAG_BIN` to the full path of its `Contents/MacOS/zigzag` executable.
2. In Terminal, run `node transfer.cjs` in the project folder and open `http://127.0.0.1:41783/`. To use the double-click launcher instead, run `chmod +x "Start TAC Designs.command"` once, then open **Start TAC Designs.command** in Finder.
3. Enter your loaded spools on the machine screen, then choose **Continue to Design**. Add a picture or lettering, choose the item and hoop, and select **Save to Computer** for a DST.

**Thread effects** adds distinct highlight and shadow threads to an artwork color, or support stitches under satin lettering. **3D preview** adds on-screen lighting. Foam puff embroidery uses a separate digitizing workflow.

## Send to a Ricoma EM-1010

Connect the Mac and Ricoma by Ethernet and verify that the Mac can reach the IP address shown on the Ricoma panel. Copy `ricoma.example.json` to `ricoma.local.json` and set `address` to the machine’s private IPv4 address. If the Mac has a dedicated Ethernet interface, you can also enter its address in `wiredAddress`. The same settings can be provided as `TAC_RICOMA_IP` and `TAC_WIRED_IP` when starting the app.

Choose **Save to Machine** for Ethernet transfer. When the app reports the file name, find it on the Ricoma under **File → Machine**. Assign the needle order, run **Trace**, and start at the machine. Stitch a scrap test before using the finished item.

## Local data and scope

Pictures are processed on the Mac. The helper listens on loopback. Thread-rack entries stay in the browser. Machine addresses, stitch files, and personal artwork are local to each setup.

## Credits

- [ZigZag](https://github.com/simpsoka/zigzag) provides the digitizing engine and is distributed by its authors under Apache 2.0.
- The Ricoma Ethernet file framing was checked against the published [ChromaTransferWeb protocol reference](https://github.com/LeineLab/ChromaTransferWeb).
- [Ricoma EM-1010 manual](https://sewingworx.co.nz/wp-content/uploads/Ricoma_EM-1010_Instruction_Manual.pdf#page=22) documents the spool numbering.
