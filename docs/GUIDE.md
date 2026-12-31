# Guide

## Workspaces

Arduino blocks are explained one by one, in Indonesian, in `docs/BLOK.md` and `docs/BLOK-LIBRARY.md`.

Press **New workspace** and choose Scratch or Arduino. Everything you do is saved by itself.

- **Share** invites someone by username, or gives you a link. Editors change things; viewers look, chat and download.
- You see where others point. A stack that someone else has picked up is locked until they let go.
- **Chat** and **Voice** are at the top. Voice needs https, and may not work in networks that block direct connections.
- The menu at the top right opens a file from your computer, saves the project to your computer, and shows the **version history**.

Going back to an older version never loses anything: what was there before stays in the list. Name a version before you try something risky, and it is kept for good.

## Scratch

This is the full TurboWarp editor. You can open .sb3, .sb2 and .sb files, and save .sb3 files that work on the Scratch website. Pen, music and the other built-in extensions work for everyone in the workspace. Extensions from unknown websites are refused, because they could read what others do here.

## Arduino

1. Choose your **board** at the top. If its pins differ from the ones in your blocks, the editor offers to move them.
2. Drag blocks. **C++ code** on the right shows the program that they make.
3. **Check** compiles the program. If there is a mistake, it shows you the block.
4. **Upload to board** sends it over USB. This needs Chrome or Edge on a computer. Choose the port of your board in the list that appears.
5. **Serial** shows what the program prints, as text or as a chart.

No board? **Simulator** runs the real program for an Uno or Nano, with the LEDs, buttons, sensors, motors and displays from your blocks.

Some boards cannot be reached from a browser. Then you download the program, and the editor tells you how to put it on the board. A Pico, for example, appears as a drive that you copy one file to.

### Libraries

Press **Libraries** and search by name, sensor or chip. **Add** installs the library on the server if needed and puts its functions in the list of blocks, at the end.

- Start with the **new … called …** block under **when Arduino starts**. It makes the object that the other blocks use.
- **Examples** shows the programs that come with the library. They tell you in which order to use its functions.
- You can also paste a link to a GitHub project, or use a .zip file. Such a library belongs to that workspace only.
- Functions that cannot become a block can still be used in the C++ blocks.

### If uploading does not work

- Use a USB cable that carries data. Many charging cables do not.
- Close other programs that use the board, such as the Arduino IDE.
- Take the wires out of pins 0 and 1 while uploading to an Uno, Nano or Mega.
- On some ESP32 boards you have to hold the BOOT button until the upload starts.

## Students

1. Open **Classes** and enter the code from your teacher. You can be in one class at a time.
2. Choose a workspace under the assignment and press **Hand in**. Your teacher gets a copy of that moment.
3. You can hand in again. The new copy replaces the old one and clears the grade.

## Teachers

- Make a class and give its code to your students, or make accounts for them: one on each line, as `username, Full name`, up to 500 at a time. The passwords are shown once. Copy or download them.
- Give assignments, with instructions and a last day if you like. Download what is handed in, then give a score from 0 to 100 and feedback.
- You can set a new password for students in your classes, or switch their account off, if you or your school made the account.
- With a school code you can join your school. You can also work without one.

## School administrators

You see the teachers and classes of your own school only. Give teachers your code, or make accounts for them. You can move a class to another teacher, and look after the accounts that your school made. On some servers you need a sign-up code from the owner to register as a school administrator.

## The owner of the server

The first account looks after the server, or the usernames in `ADMIN_USERS`. When that person chooses a board that is not installed yet, the site offers to install it. The files `README.md` and `deploy.md` that come with the program explain installation, settings and backups.

## Safety

- Passwords are stored as scrypt hashes. After several wrong attempts, logging in is blocked for a minute.
- Programs from users are only compiled on the server and never run there. The compiler works in a closed-off space without network access.
- Accounts cannot be deleted, and there is no password recovery by email. Ask your teacher, your school or the owner.
