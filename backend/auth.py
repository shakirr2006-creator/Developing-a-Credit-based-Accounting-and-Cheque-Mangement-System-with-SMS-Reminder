import base64
from functools import wraps
from flask import request, jsonify
from database import query_db

def requires_auth(f):
    """ Validate a mock Base64 token matching the username for demonstration purposes. """
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({"error": "Unauthorized. Bearer token required in Authorization header."}), 401
        
        token = auth_header.split(' ')[1]
        try:
            username = base64.b64decode(token).decode('utf-8')
            user = query_db('SELECT * FROM users WHERE username = ?', (username,), one=True)
            if not user:
                return jsonify({"error": "Unauthorized"}), 401
            request.user = user
            return f(*args, **kwargs)
        except Exception:
            return jsonify({"error": "Unauthorized. Invalid token."}), 401
    return decorated

def require_admin(f):
    """ Require an Admin role to access routes. Must be stacked with @requires_auth. """
    @wraps(f)
    def decorated(*args, **kwargs):
        if request.user['role'] != 'Admin':
            return jsonify({"error": "Forbidden. Admin privileges required."}), 403
        return f(*args, **kwargs)
    return requires_auth(decorated)
