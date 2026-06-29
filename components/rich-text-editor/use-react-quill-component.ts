"use client";

import React, { useCallback, useEffect, useState } from "react";
import type Quill from "quill";
import { registerAutoReplaceModule } from "./auto-replace";

export type ReactQuillInstance = {
  getEditor: () => Quill;
};

export type ReactQuillComponentType = React.ComponentType<Record<string, unknown>>;

type ReactQuillLoadState = {
  Component: ReactQuillComponentType | null;
  error: string;
  isLoading: boolean;
};

export function useReactQuillComponent() {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<ReactQuillLoadState>({
    Component: null,
    error: "",
    isLoading: true,
  });

  useEffect(() => {
    let mounted = true;

    import("react-quill-new")
      .then((module) => {
        if (!mounted) return;

        registerAutoReplaceModule(module.Quill);
        setState({
          Component: module.default as ReactQuillComponentType,
          error: "",
          isLoading: false,
        });
      })
      .catch(() => {
        if (!mounted) return;

        setState({
          Component: null,
          error: "The editor failed to load. Please try again.",
          isLoading: false,
        });
      });

    return () => {
      mounted = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({
      Component: null,
      error: "",
      isLoading: true,
    });
    setAttempt((current) => current + 1);
  }, []);

  return {
    ReactQuill: state.Component,
    editorLoadError: state.error,
    isEditorLoading: state.isLoading,
    retryLoadEditor: retry,
  };
}
