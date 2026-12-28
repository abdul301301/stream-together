const messageReducer = (state: any, { type, payload }: any) => {
  switch (type) {
    case "FETCH_MESSAGES":
      const messages = payload.messages.reduce((acc: any, message: any) => {
        return {
          ...acc,
          [message.id]: message,
        };
      }, {});
      return {
        ...state,
        [payload.channelId]: { ...state[payload.channelId], ...messages },
      };
    case "INSERT_MESSAGE": {
      const { id, channel_id, client_id } = payload;
      const { [client_id]: _, ...otherMessages } = state[channel_id] || {};
      return {
        ...state,
        [channel_id]: {
          ...otherMessages,
          [id || client_id]: payload,
        },
      };
    }
    case "UPDATE_MESSAGE":
      return {
        ...state,
        [payload.channel_id]: {
          ...state[payload.channel_id],
          [payload.id]: payload,
        },
      };
    case "PATCH_MESSAGE": {
      const channelMessages = state[payload.channelId] || {};
      const targetKey = Object.keys(channelMessages).find((key) => {
        const message = channelMessages[key];
        return (
          key === payload.messageId ||
          String(message.id) === String(payload.messageId)
        );
      });
      if (!targetKey) return state;
      return {
        ...state,
        [payload.channelId]: {
          ...channelMessages,
          [targetKey]: {
            ...channelMessages[targetKey],
            ...payload.patch,
          },
        },
      };
    }
    case "MARK_MESSAGE_FAILED": {
      const channelMessages = state[payload.channelId] || {};
      let changed = false;
      const updated: any = {};
      Object.entries<any>(channelMessages).forEach(([key, message]) => {
        if (message.client_id === payload.clientId) {
          updated[key] = { ...message, failed: true };
          changed = true;
        } else {
          updated[key] = message;
        }
      });
      if (!changed) return state;
      return {
        ...state,
        [payload.channelId]: updated,
      };
    }
    case "UPDATE_MESSAGE_REACTIONS": {
      const channelMessages = state[payload.channelId] || {};
      const targetKey = Object.keys(channelMessages).find((key) => {
        const message = channelMessages[key];
        return (
          key === payload.messageId ||
          String(message.id) === String(payload.messageId)
        );
      });
      if (!targetKey) return state;
      return {
        ...state,
        [payload.channelId]: {
          ...channelMessages,
          [targetKey]: {
            ...channelMessages[targetKey],
            reactions: payload.reactions,
          },
        },
      };
    }
    case "SET_CHANNEL_REACTIONS": {
      const channelMessages = state[payload.channelId];
      if (!channelMessages) return state;
      let changed = false;
      const updated: any = {};
      Object.entries<any>(channelMessages).forEach(([key, message]) => {
        if (!message.id) {
          updated[key] = message;
          return;
        }
        const nextReactions = payload.reactions[message.id] || [];
        const prevReactions = message.reactions || [];
        if (JSON.stringify(prevReactions) !== JSON.stringify(nextReactions)) {
          changed = true;
          updated[key] = { ...message, reactions: nextReactions };
        } else {
          updated[key] = message;
        }
      });
      if (!changed) return state;
      return {
        ...state,
        [payload.channelId]: updated,
      };
    }
    default:
      return state;
  }
};

export default messageReducer;
