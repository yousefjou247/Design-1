class JooError(Exception):
    """An expected problem with a message that is safe to show the user."""

    status_code = 400


class NotFound(JooError):
    status_code = 404


class Conflict(JooError):
    status_code = 409


class ApprovalRequired(JooError):
    status_code = 403


class NotConnected(JooError):
    status_code = 409
