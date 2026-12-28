import { createContext, useContext, useReducer } from "react";
import memberReducer from "./memberReducer";
import Alert from "components/Alert";
import useAuth from "context/AuthContext";
import useChannel from "context/ChannelContext";
import useUser from "context/UserContext";
import useModal from "context/ModalContext";
import useEventCallback from "hooks/useEventCallback";
import {
  addMember as dbAddMember,
  changeMemberRole,
  removeMember as dbRemoveMember,
  fetchUsersMember as dbFetchUsersMember,
  fetchChannelsMember as dbFetchChannelsMember,
} from "db/api";
import {
  isRealtimeConfigured,
  sendRoomEvent,
  subscribeRoom,
} from "helpers/realtime";

const initVal = {};
const MemberContext = createContext<any>(initVal);

export const MemberProvider = ({ children }: any) => {
  const [state, dispatch] = useReducer(memberReducer, initVal);
  const { userId } = useAuth();
  const {
    setChannels,
    fetchChannel,
    channels,
    removeChannel,
    selectedChannel,
    setSelectedChannel,
    setStatus,
  } = useChannel();
  const { setUsers } = useUser();
  const { setModal } = useModal();

  const applyUserMembers = useEventCallback(
    (data) => {
      const previous = Object.values<any>(state).filter(
        (member) => member.user_id === userId
      );
      const previousIds = new Set(previous.map((m) => m.channel_id));
      const nextIds = new Set(data.map((m) => m.channel_id));

      previous.forEach((member) => {
        if (!nextIds.has(member.channel_id)) {
          removeChannel(member.channel_id);
          if (selectedChannel === member.channel_id) {
            setSelectedChannel("");
          }
        }
      });

      data.forEach((member) => {
        if (!previousIds.has(member.channel_id) && !channels[member.channel_id]) {
          fetchChannel(member.channel_id);
        }
      });

      dispatch({
        type: "SET_USER_MEMBERS",
        payload: { userId, members: data },
      });
      setChannels(data.map((member) => member.channels));
    },
    [state, channels, selectedChannel, userId]
  );

  // ACTIONS
  const addMember = async (username) => {
    setStatus("loading");
    const channelId = selectedChannel;
    try {
      const message = await dbAddMember({
        username,
        channelId,
        actorId: userId,
      });
      setModal(<Alert>{message}</Alert>);
      if (message === "Member added successfully") {
        await fetchChannelsMember(channelId);
        sendRoomEvent(channelId, userId, "members:update", { channelId });
      }
    } catch (error) {
      setModal(<Alert>{error.message}</Alert>);
    } finally {
      setStatus("idle");
    }
  };

  const changeRole = async (targetUserId, role) => {
    const channelId = selectedChannel;
    await changeMemberRole({
      userId: targetUserId,
      role,
      channelId,
      actorId: userId,
    });
    await fetchChannelsMember(channelId);
    sendRoomEvent(channelId, userId, "members:update", {
      channelId,
      targetUserId,
      role,
    });
  };

  const removeMember = async (targetUserId) => {
    const channelId = selectedChannel;
    await dbRemoveMember({
      userId: targetUserId,
      channelId,
      actorId: userId,
    });
    if (targetUserId !== userId) {
      await fetchChannelsMember(channelId);
    } else {
      await fetchUsersMember();
    }
    sendRoomEvent(channelId, userId, "members:update", {
      channelId,
      removedUserId: targetUserId,
    });
  };

  const fetchUsersMember = async () => {
    try {
      const data = await dbFetchUsersMember(userId);
      applyUserMembers(data);
    } catch (error) {
      // ignore transient polling errors
    }
  };

  const subscribeUsersMember = () => {
    fetchUsersMember();
    const intervalId = setInterval(
      fetchUsersMember,
      isRealtimeConfigured ? 8000 : 2000
    );
    return () => clearInterval(intervalId);
  };

  const fetchChannelsMember = async (channelId) => {
    try {
      const data = await dbFetchChannelsMember(channelId);
      setUsers(data);
      dispatch({ type: "FETCH_CHANNELS_MEMBER", payload: data });
    } catch (error) {
      // ignore transient errors
    }
  };

  const subscribeChannelsMember = (channelId) => {
    let cancelled = false;
    let refreshTimer: any = null;
    const poll = async () => {
      try {
        const data = await dbFetchChannelsMember(channelId);
        if (cancelled) return;
        setUsers(data);
        dispatch({ type: "SET_CHANNEL_MEMBERS", payload: { channelId, members: data } });
      } catch (error) {
        // ignore transient errors
      }
    };
    const scheduleRefresh = () => {
      if (cancelled) return;
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(poll, 80);
    };
    poll();
    const intervalId = setInterval(
      poll,
      isRealtimeConfigured ? 15000 : 2000
    );
    const unsubscribeRealtime =
      isRealtimeConfigured && userId
        ? subscribeRoom(channelId, userId, (event, payload) => {
            if (
              event === "members:update" ||
              event === "__connected" ||
              event === "channel:deleted"
            ) {
              scheduleRefresh();
              if (
                payload?.removedUserId === userId ||
                payload?.targetUserId === userId
              ) {
                fetchUsersMember();
              }
            }
          })
        : () => {};
    return () => {
      cancelled = true;
      clearInterval(intervalId);
      clearTimeout(refreshTimer);
      unsubscribeRealtime();
    };
  };

  const value = {
    members: state,
    addMember,
    changeRole,
    removeMember,
    fetchUsersMember,
    subscribeUsersMember,
    fetchChannelsMember,
    subscribeChannelsMember,
  };
  return (
    <MemberContext.Provider {...{ value }}>{children}</MemberContext.Provider>
  );
};

const useMember = () => {
  const context = useContext(MemberContext);
  if (context === undefined) {
    throw new Error("useMember should be use within its provider");
  }
  return context;
};

export default useMember;
