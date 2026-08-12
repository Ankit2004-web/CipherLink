"""WSGI entrypoint for production servers (Gunicorn / Render / Railway)."""

from web.app import app as application

app = application
