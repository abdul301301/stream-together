import React from "react";
import useAuth from "context/AuthContext";
import useError from "hooks/useError";
import Button from "components/Button";
import GoogleSignInButton from "components/GoogleSignInButton";
import ThemeToggle from "components/ThemeToggle";
import { AUTHOR, FAQS } from "helpers/site";
import {
  BiCheck,
  BiLink,
  BiLogoGithub,
  BiPlay,
  BiSearch,
  BiSmile,
  BiSolidAddToQueue,
  BiSolidCog,
  BiSolidEnvelope,
  BiSolidMusic,
  BiVideo,
} from "react-icons/bi";

const logo = "/stream-together-logo.png";

const FEATURES = [
  {
    icon: <BiPlay />,
    title: "Synced Playback",
    text: "Everyone in the channel sees the same part of the video or song at the same time. Admins control play, pause, and seek.",
  },
  {
    icon: <BiSearch />,
    title: "YouTube Video Search",
    text: "Search YouTube inside the app and pick a video from the results list. Press Load more to see more videos.",
  },
  {
    icon: <BiSolidMusic />,
    title: "Playlists, Drive and Direct Links",
    text: "Paste a YouTube playlist, a Google Drive video, a Vimeo link, or a direct MP4 link. Add a whole playlist to the queue in one click.",
  },
  {
    icon: <BiSmile />,
    title: "WhatsApp-style Group Chat",
    text: "Reply to messages, react with any emoji, send emojis, see who reacted, and delete your own messages for everyone.",
  },
  {
    icon: <BiSolidAddToQueue />,
    title: "Shared Queue",
    text: "Build the watchlist together. Reorder tracks by drag and drop, and play any item from the queue.",
  },
  {
    icon: <BiLink />,
    title: "Private Invite Links",
    text: "Create a private channel and share one invite link. Friends join straight from the link on any browser.",
  },
  {
    icon: <BiSolidCog />,
    title: "Roles and Admin Controls",
    text: "Creators and admins can edit or delete the channel, invite people, and manage members. The creator can promote or demote admins.",
  },
  {
    icon: <BiVideo />,
    title: "Fullscreen Player on Any Screen",
    text: "The player fits the video to the room edges, and the fullscreen button expands it to the whole screen on desktop and phone.",
  },
];

const Landing = () => {
  const { error, dismissError, logInAnonymous, isLoading } = useAuth();
  const errorComponent = useError(error, dismissError);
  const starting = isLoading === "anon";
  const year = new Date().getFullYear();

  const start = () => {
    if (starting) return;
    logInAnonymous();
  };

  return (
    <div id="top" className="h-full overflow-y-auto bg-primary text-secondary">
      {errorComponent}

      <header className="sticky top-0 z-30 border-b border-neutral-800 bg-primary/90 backdrop-blur">
        <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5">
          <a href="#top" className="flex items-center gap-2.5" aria-label="Stream Together home">
            <img
              src={logo}
              alt="Stream Together logo"
              width={36}
              height={36}
              className="w-9 h-9 rounded-xl theme-logo"
            />
            <span className="font-bold text-lg tracking-tight">Stream Together</span>
          </a>
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-7 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-sm font-medium text-neutral-300"
          >
            <a href="#features" className="hover:text-cta">Features</a>
            <a href="#how-it-works" className="hover:text-cta">How it works</a>
            <a href="#faq" className="hover:text-cta">FAQ</a>
            <a
              href={AUTHOR.repo}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-cta"
            >
              <BiLogoGithub className="text-base" />
              GitHub
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              type="cta"
              loading={starting}
              onClick={start}
              className="font-semibold text-sm !py-2"
            >
              Start Free
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-12 pb-14 md:pt-20 md:pb-20 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <h1 className="text-4xl md:text-5xl xl:text-6xl font-extrabold leading-[1.08] tracking-tight">
              Free Group Streaming and Chat{" "}
              <span className="block text-cta">Listen and Watch Together With Friends</span>
            </h1>
            <p className="text-neutral-300 mt-5 text-base md:text-lg leading-relaxed max-w-xl">
              Stream Together is a free group watch party site. Create a private
              room, invite your friends, and listen to music or stream YouTube
              videos, playlists, Google Drive videos, and direct video links in
              sync. Chat in real time while everyone watches the same moment.
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mt-7">
              <Button
                type="cta"
                loading={starting}
                onClick={start}
                className="font-bold text-base md:text-lg !py-3 !px-6 flex items-center justify-center gap-2"
              >
                <BiPlay className="text-2xl" />
                Start Watching Free
              </Button>
              <GoogleSignInButton className="items-center sm:items-start" />
            </div>
            <p className="text-xs text-neutral-400 mt-4">
              No download. No credit card. Works on phone and desktop.
            </p>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 mt-6 text-xs text-neutral-300">
              {["YouTube Search", "Playlists", "Drive + Direct Links", "Roles"].map(
                (item) => (
                  <li key={item} className="inline-flex items-center gap-1.5">
                    <BiCheck className="text-cta" />
                    {item}
                  </li>
                )
              )}
            </ul>
          </div>

          <div className="relative">
            <div className="rounded-2xl border border-neutral-700 bg-neutral-900 shadow-2xl overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-neutral-800">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
                <span className="ml-2 text-xs text-neutral-400">
                  Movie Night Room
                </span>
                <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-cta">
                  <span className="w-1.5 h-1.5 rounded-full bg-cta animate-pulse" />
                  Synced
                </span>
              </div>
              <div className="aspect-video bg-gradient-to-br from-neutral-800 via-neutral-900 to-black text-white flex items-center justify-center relative">
                <div className="w-16 h-16 rounded-full bg-cta/90 text-primary flex items-center justify-center text-3xl shadow-lg">
                  <BiPlay />
                </div>
                <div className="absolute left-4 right-4 bottom-4">
                  <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div className="h-full w-2/3 bg-cta rounded-full" />
                  </div>
                  <p className="text-[11px] text-white/75 mt-2">
                    Now playing together • 5 watching
                  </p>
                </div>
              </div>
              <div className="p-4 grid grid-cols-5 gap-3">
                <div className="col-span-2 hidden sm:block">
                  <p className="text-xs font-semibold text-neutral-400 mb-2">
                    Up Next
                  </p>
                  <div className="space-y-2">
                    {["Movie trailer", "Music playlist", "Drive video"].map(
                      (name, index) => (
                        <div
                          key={name}
                          className="flex items-center gap-2 text-[11px] text-neutral-300"
                        >
                          <span className="w-5 h-5 rounded bg-neutral-800 flex items-center justify-center text-[10px]">
                            {index + 1}
                          </span>
                          <span className="truncate">{name}</span>
                        </div>
                      )
                    )}
                  </div>
                </div>
                <div className="col-span-3 space-y-2">
                  <div className="max-w-[95%] rounded-xl rounded-tl-none bg-[#202c33] px-3 py-2 text-xs">
                    <p className="text-cta font-semibold text-[10px]">Sam</p>
                    This one is so good 🔥
                    <span className="block text-[10px] text-neutral-400 mt-1">
                      👍 3&nbsp;&nbsp;❤️ 2
                    </span>
                  </div>
                  <div className="ml-auto max-w-[95%] rounded-xl rounded-tr-none bg-[#005c4b] px-3 py-2 text-xs">
                    Adding the next one to the queue
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-neutral-500 pt-1">
                    <BiSmile /> Reactions, emojis and replies
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-neutral-800 bg-neutral-900/40">
          <div className="mx-auto grid max-w-6xl gap-4 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Search + Load more", "Find videos without leaving the chat"],
              ["Playlists in one click", "Play the first video or queue all"],
              ["Drive & direct video", "Watch videos from more sources"],
              ["Admin roles", "Promote admins and protect the room"],
            ].map(([title, text]) => (
              <div
                key={title}
                className="rounded-xl border border-neutral-800 bg-neutral-900 p-4"
              >
                <p className="font-semibold text-sm text-cta">{title}</p>
                <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 md:py-20" id="what">
          <p className="text-cta font-semibold text-sm uppercase tracking-wider">
            What is Stream Together
          </p>
          <h2 className="text-3xl md:text-4xl font-bold mt-2 max-w-2xl">
            One room for your group chat, your watchlist, and your music
          </h2>
          <p className="text-neutral-300 mt-4 max-w-3xl leading-relaxed">
            Stream Together is a real-time group streaming and chat room. Create
            a private channel, share the invite link, search YouTube or paste a
            playlist or video link, and let everyone watch or listen in sync
            while they talk in a chat that feels like WhatsApp.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
            {[
              [
                <BiPlay key="icon" />,
                "Synchronized Playback",
                "Play, pause, and seek are shared with every member in the channel.",
              ],
              [
                <BiSmile key="icon" />,
                "Live Group Chat",
                "Reply, react, send emojis and see who reacted while the video plays.",
              ],
              [
                <BiSolidAddToQueue key="icon" />,
                "Shared Queue",
                "Anyone with admin rights can add videos and reorder the list.",
              ],
              [
                <BiSolidCog key="icon" />,
                "Private Rooms with Roles",
                "Invite-only channels with creator, admin, and member permissions.",
              ],
            ].map(([icon, title, text], index) => (
              <div
                key={index}
                className="rounded-xl border border-neutral-800 bg-neutral-900 p-5"
              >
                <div className="w-10 h-10 rounded-lg bg-cta/15 text-cta flex items-center justify-center text-2xl">
                  {icon}
                </div>
                <h3 className="font-semibold mt-3">{title}</h3>
                <p className="text-sm text-neutral-400 mt-1.5 leading-relaxed">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section
          className="border-y border-neutral-800 bg-neutral-900/40"
          id="how-it-works"
        >
          <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
            <p className="text-cta font-semibold text-sm uppercase tracking-wider">
              How It Works
            </p>
            <h2 className="text-3xl md:text-4xl font-bold mt-2">
              Start a shared watch room in three simple steps
            </h2>
            <div className="grid md:grid-cols-3 gap-5 mt-9">
              {[
                {
                  n: "01",
                  title: "Create a Channel",
                  text: "Open a private room in seconds. Give it a name and you are ready.",
                  icon: <BiLink />,
                },
                {
                  n: "02",
                  title: "Invite Your Friends",
                  text: "Copy the invite link and send it to your group. Friends join with one click.",
                  icon: <BiSmile />,
                },
                {
                  n: "03",
                  title: "Search, Chat, and Stream",
                  text: "Search YouTube or paste a video or playlist link. Chat and react while it plays in sync.",
                  icon: <BiVideo />,
                },
              ].map((step) => (
                <div
                  key={step.n}
                  className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 relative"
                >
                  <span className="text-4xl font-extrabold text-neutral-700">
                    {step.n}
                  </span>
                  <div className="text-cta text-3xl mt-3">{step.icon}</div>
                  <h3 className="text-xl font-semibold mt-3">{step.title}</h3>
                  <p className="text-sm text-neutral-400 mt-2 leading-relaxed">
                    {step.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 md:py-20">
          <p className="text-cta font-semibold text-sm uppercase tracking-wider">
            Why Stream Together
          </p>
          <h2 className="text-3xl md:text-4xl font-bold mt-2 max-w-2xl">
            Watching together is better when the room works like a group chat
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 mt-8">
            {[
              [
                "Watch From Anywhere",
                "Bring friends into the same channel even when you are far apart. It works in the browser on any device.",
              ],
              [
                "Talk About Every Scene or Song",
                "Reply to a message, send reactions, or share the next video without leaving the conversation.",
              ],
              [
                "Pick Together",
                "Search YouTube, load playlists, or paste a Google Drive link, then add it to the shared queue.",
              ],
              [
                "Stay in Control",
                "The channel creator can promote members to admin. Members cannot delete or edit the channel.",
              ],
            ].map(([title, text]) => (
              <div
                key={title}
                className="flex gap-3 rounded-xl border border-neutral-800 bg-neutral-900 p-5"
              >
                <span className="mt-1 text-cta text-xl shrink-0">
                  <BiCheck />
                </span>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="text-sm text-neutral-400 mt-1.5 leading-relaxed">
                    {text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          className="border-y border-neutral-800 bg-neutral-900/40"
          id="features"
        >
          <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
            <p className="text-cta font-semibold text-sm uppercase tracking-wider">
              Features
            </p>
            <h2 className="text-3xl md:text-4xl font-bold mt-2 max-w-2xl">
              Everything you need for a shared watch party
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-9">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="rounded-xl border border-neutral-800 bg-neutral-900 p-5"
                >
                  <div className="w-10 h-10 rounded-lg bg-cta/15 text-cta flex items-center justify-center text-2xl">
                    {feature.icon}
                  </div>
                  <h3 className="font-semibold mt-3">{feature.title}</h3>
                  <p className="text-sm text-neutral-400 mt-1.5 leading-relaxed">
                    {feature.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 md:py-20" id="faq">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
            <div>
              <p className="text-cta font-semibold text-sm uppercase tracking-wider">
                FAQ
              </p>
              <h2 className="text-3xl md:text-4xl font-bold mt-2">
                Questions? Answers.
              </h2>
              <p className="text-neutral-400 mt-4 text-sm leading-relaxed">
                Everything you need to know about free group streaming, private
                rooms, and watching together with friends.
              </p>
            </div>
            <div className="space-y-3">
              {FAQS.map((item) => (
                <details
                  key={item.q}
                  className="group rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-3 open:border-neutral-700"
                >
                  <summary className="cursor-pointer list-none flex items-center justify-between gap-3 font-semibold text-sm md:text-base">
                    {item.q}
                    <span className="text-cta text-xl leading-none group-open:rotate-45 transition-transform shrink-0">
                      +
                    </span>
                  </summary>
                  <p className="text-sm text-neutral-400 mt-3 leading-relaxed">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-16">
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-6 md:p-8 grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <p className="text-cta font-semibold text-xs uppercase tracking-wider">
                Made and developed by
              </p>
              <h2 className="text-2xl md:text-3xl font-bold mt-2">
                Ali Hamza
              </h2>
              <p className="text-neutral-300 mt-2 text-sm md:text-base leading-relaxed max-w-2xl">
                Founder of{" "}
                <a
                  href={AUTHOR.companyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-cta hover:underline"
                >
                  Hamvero
                </a>{" "}
                and creator of Stream Together. The source code is open on
                GitHub.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 md:justify-end">
              <a
                href={AUTHOR.github}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-neutral-700 px-4 py-2 text-sm font-semibold hover:border-cta hover:text-cta"
              >
                GitHub Profile
              </a>
              <a
                href={AUTHOR.repo}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-neutral-700 px-4 py-2 text-sm font-semibold hover:border-cta hover:text-cta"
              >
                Source Code
              </a>
              <a
                href={AUTHOR.companyUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-neutral-700 px-4 py-2 text-sm font-semibold hover:border-cta hover:text-cta"
              >
                Hamvero
              </a>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-16">
          <div className="rounded-2xl border border-cta/30 bg-gradient-to-br from-cta/15 via-neutral-900 to-neutral-900 p-8 md:p-12 text-center">
            <h2 className="text-3xl md:text-4xl font-bold">
              Stop watching alone.
            </h2>
            <p className="text-neutral-300 mt-3 max-w-xl mx-auto">
              Create a private channel, invite your friends, and turn your next
              video or playlist into a shared night in.
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-center mt-7">
              <Button
                type="cta"
                loading={starting}
                onClick={start}
                className="font-bold text-base !py-3 !px-6 flex items-center justify-center gap-2"
              >
                <BiPlay className="text-2xl" />
                Start Streaming Free
              </Button>
              <GoogleSignInButton className="items-center sm:items-start" />
            </div>
            <p className="text-xs text-neutral-400 mt-4">
              No account needed. Sign in with Google if you want to keep the
              same profile.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-neutral-800">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 md:grid-cols-[1.2fr_0.8fr_0.8fr]">
          <div>
            <div className="flex items-center gap-2">
              <img
                src={logo}
                alt="Stream Together logo"
                width={28}
                height={28}
                className="w-7 h-7 rounded-lg theme-logo"
              />
              <span className="font-semibold">Stream Together</span>
            </div>
            <p className="text-sm text-neutral-400 mt-3 leading-relaxed max-w-sm">
              Free group streaming and chat. Listen to music and watch videos
              together with your friends in sync.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold">Explore</p>
            <ul className="mt-3 space-y-2 text-sm text-neutral-400">
              <li><a href="#features" className="hover:text-cta">Features</a></li>
              <li><a href="#how-it-works" className="hover:text-cta">How it works</a></li>
              <li><a href="#faq" className="hover:text-cta">FAQ</a></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold">Connect</p>
            <ul className="mt-3 space-y-2 text-sm text-neutral-400">
              <li>
                <a href={AUTHOR.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-cta">
                  <BiLogoGithub /> GitHub Profile
                </a>
              </li>
              <li>
                <a href={AUTHOR.repo} target="_blank" rel="noreferrer" className="hover:text-cta">
                  Stream Together Repo
                </a>
              </li>
              <li>
                <a href={AUTHOR.companyUrl} target="_blank" rel="noreferrer" className="hover:text-cta">
                  Hamvero
                </a>
              </li>
              <li>
                <a href={`mailto:${AUTHOR.email}`} className="inline-flex items-center gap-1.5 hover:text-cta">
                  <BiSolidEnvelope /> Email
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-neutral-800">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-5 text-xs text-neutral-400 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {year} Stream Together. Made and developed by Ali Hamza, founder of Hamvero.
            </p>
            <p>Free group streaming and chat for friends.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
