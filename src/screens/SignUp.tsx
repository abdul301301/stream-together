import React, { useState } from "react";
import useUser from "context/UserContext";
import Button from "components/Button";
import Input from "components/Input";
import GoogleSignInButton from "components/GoogleSignInButton";
import ThemeToggle from "components/ThemeToggle";
import { BiRefresh } from "react-icons/bi";

const SignUp = () => {
  const [name, setName] = useState<any>("");
  const [seed, setSeed] = useState(Math.random());
  const { createUser, status } = useUser();
  const loading = status === "loading";

  const onFormSubmit = (e) => {
    e.preventDefault();
    const trimedName = name.trim();
    if (trimedName && !loading) {
      createUser(trimedName, generateAvatar(seed));
    }
  };

  const generateAvatar = (seed) =>
    `https://api.dicebear.com/7.x/pixel-art/svg?seed=${seed}`;

  return (
    <div className="relative flex items-center justify-center h-full overflow-y-auto py-8">
      <div className="absolute top-4 right-5">
        <ThemeToggle />
      </div>
      <form onSubmit={onFormSubmit} className="w-72">
        <div className="w-3/4 mx-auto mb-6">
          <img
            className="min-h-[216px]"
            src={generateAvatar(seed)}
            alt="avatar"
          />
          <div className="w-full flex justify-around mt-3">
            <div
              className="cursor-pointer p-1"
              title="reload"
              onClick={() => setSeed(Math.random())}
            >
              <BiRefresh className="text-3xl" />
            </div>
          </div>
        </div>
        <div>
          <Input
            autoFocus
            setValue={(val) => setName(val.trimStart())}
            value={name}
            placeholder="Enter Your Name"
            className={`h-10 border-b-2 ${name ? "border-cta" : ""}`}
            type="text"
          />
        </div>
        <Button
          type="cta"
          loading={loading}
          className="mt-5 md:text-lg w-full font-semibold"
          disabled={!name.trim() || loading}
        >
          {loading ? "Creating..." : "Start Streaming"}
        </Button>
        <div className="flex items-center gap-3 my-5 text-xs text-neutral-500">
          <span className="h-px bg-neutral-700 flex-1" />
          OR
          <span className="h-px bg-neutral-700 flex-1" />
        </div>
        <GoogleSignInButton />
      </form>
    </div>
  );
};

export default SignUp;
