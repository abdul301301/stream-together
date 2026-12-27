import React, { useState } from "react";
import useChannel from "context/ChannelContext";
import Button from "components/Button";
import Input from "components/Input";
import useMember from "context/MemberContext";
import { overrideTailwindClasses } from "tailwind-override";

const ChannelAddMember = ({ className = "" }: any) => {
  const [username, setUsername] = useState<any>("");
  const { status } = useChannel();
  const { addMember } = useMember();

  const loading = status === "loading";

  const onSubmitForm = async (event) => {
    event.preventDefault();
    if (!username || loading) return;
    await addMember(username);
    setUsername("");
  };

  const handleOnChange = (val) => {
    const newVal = val.toLowerCase().replace(" ", "");
    setUsername(newVal);
  };

  return (
    <div className={overrideTailwindClasses(`my-11 ${className}`)}>
      <h2 className="text-2xl font-semibold">Add a Member</h2>
      <form className="mt-3.5" onSubmit={onSubmitForm}>
        <label htmlFor="">Username</label>
        <div className="relative">
          <p className="absolute top-1/2 left-2 -translate-y-1/2">@</p>
          <Input
            value={username}
            setValue={handleOnChange}
            className="my-1 pl-6"
            type="text"
            placeholder="name-0000"
          />
        </div>
        <Button
          type="cta"
          loading={loading}
          disabled={!username || loading}
          className="w-full my-3.5"
        >
          {loading ? "Adding..." : "Add Member"}
        </Button>
      </form>
    </div>
  );
};

export default ChannelAddMember;
