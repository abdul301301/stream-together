"use client";

import React, { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PageProvider } from "context/PageContext";
import { ModalProvider } from "context/ModalContext";
import { ErrorBoundary } from "react-error-boundary";
import ErrorComponent from "./ErrorComponent";
import { PlaylistProvider } from "context/PlaylistContex";
import { TrackProvider } from "context/TrackContext";
import { AuthProvider } from "context/AuthContext";
import { UserProvider } from "context/UserContext";
import { ChannelProvider } from "context/ChannelContext";
import { MemberProvider } from "context/MemberContext";
import { MessageProvider } from "context/MessageContext";
import Router from "./Router";

const App = () => {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <ErrorBoundary FallbackComponent={ErrorComponent}>
      <QueryClientProvider client={queryClient}>
        <ModalProvider>
          <AuthProvider>
            <UserProvider>
              <PageProvider>
                <PlaylistProvider>
                  <TrackProvider>
                    <ChannelProvider>
                      <MemberProvider>
                        <MessageProvider>
                          <Router />
                        </MessageProvider>
                      </MemberProvider>
                    </ChannelProvider>
                  </TrackProvider>
                </PlaylistProvider>
              </PageProvider>
            </UserProvider>
          </AuthProvider>
        </ModalProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
