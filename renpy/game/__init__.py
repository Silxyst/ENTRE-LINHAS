# ENTRE LINHAS - Ren'Py 8.6.2
# Initialization script

# Sistema de flags de escolha
default _flags = {}

def set_flag(flag_id, value=True):
    _flags[flag_id] = value
    return _flags.get(flag_id, False)

def has_flag(flag_id):
    return _flags.get(flag_id, False)

def get_flag_value(flag_id):
    return _flags.get(flag_id, False)

def get_saved_flags():
    return _flags.duplicate()

def load_flags_from_save(flags):
    global _flags
    _flags = flags.duplicate()

def check_conditions(conditions):
    for condition in conditions:
        if not has_flag(condition):
            return False
    return True