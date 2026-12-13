// Set by the server when someone signs out or deletes their account. The
// browser then clears what it kept for them, such as their Career Visibility
// Playbook copy (ClearDeviceOnSignOut).
export const CLEAR_DEVICE_COOKIE = "buggle-clear-device";

/** Where the Career Visibility Playbook keeps each learner's copy in the browser. */
export const PLAYBOOK_STORAGE_PREFIX = "cvp:";
