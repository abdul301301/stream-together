import React from "react";
import heroImage from "assets/hero-section.jpg";
import heroImageMobile from "assets/hero-section-mobile.jpg";
import logo from "assets/stream-together-logo.png";
import useAuth from "context/AuthContext";
import useError from "hooks/useError";
import useMediaQuery from "hooks/useMediaQuery";
import Button from "components/Button";
import {
  BiLogoGithub,
  BiSolidEnvelope,
  BiSolidUser,
} from "react-icons/bi";

const Landing = () => {
  const isMobile = useMediaQuery();
  const { error, dismissError, logInAnonymous, isLoading } = useAuth();
  const errorComponent = useError(error, dismissError);

  return (
    <div
      style={{
        backgroundImage: `url('${isMobile ? heroImageMobile : heroImage}')`,
      }}
      className="bg-cover bg-blend-overlay bg-center h-full bg-primary 
      flex flex-col justify-center items-center text-center"
    >
      {errorComponent}
      <div>
        <img
          src={logo}
          alt="Stream Together logo"
          className="w-20 h-20 mx-auto mb-4 rounded-2xl shadow-lg"
        />
        <h1 className="text-5xl md:text-6xl m-3">STREAM TOGETHER</h1>
        <p className="text-base md:text-lg mx-3 max-w-xl">
          Paste a YouTube or Vimeo link, or a direct video link, and stream in
          sync with your friends. Chat while you watch and listen together.
        </p>
        <div className="flex sm:items-center justify-center flex-col sm:flex-row gap-2 text-primary md:text-lg m-10">
          <Button
            type="secondary"
            className="font-semibold py-3 flex gap-3 items-center justify-center"
            onClick={logInAnonymous}
            disabled={isLoading === "anon"}
          >
            <BiSolidUser className="text-2xl" />
            Start Streaming
          </Button>
        </div>
      </div>
      <footer className="absolute w-full bottom-0 left-0 flex justify-center">
        <a
          target="_blank"
          href="https://github.com/AliHamza-Coder"
          rel="noreferrer"
          className="text-2xl mx-4 my-4 p-1"
          title="GitHub: AliHamza-Coder"
        >
          <BiLogoGithub />
        </a>
        <a
          href="mailto:mralihamza.bz@gmail.com"
          className="text-2xl mx-4 my-4 p-1"
          title="Email: mralihamza.bz@gmail.com"
        >
          <BiSolidEnvelope />
        </a>
      </footer>
    </div>
  );
};

export default Landing;
