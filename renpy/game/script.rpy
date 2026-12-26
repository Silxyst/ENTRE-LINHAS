# ENTRE LINHAS - Ren'Py 8.6.2 Migration Prototype
# Migrated from Godot 4.8 prototype

# Biblioteca do Ren'Py
include python

# --- Configurações do Jogo ---

title "ENTRE LINHAS"
developer "ENTRE LINHAS Project"
url "https://entre-linhas.example.com"

# Versão do save format
renpy {
    store_version = "1.0.0"
}

# --- Definição de Personagens ---

define s = Character("Protagonista", kind=CharacterKind.narrator)
define m = Character("Mãe", kind=CharacterKind.female)
define o = Character("Olivia", kind=CharacterKind.female)
define e = Character("Ethan", kind=CharacterKind.male)

# --- Cenários e Fundos ---

image bg_living_room:
    "assets/environments/living_room.jpg"

image bg_college_main_hall:
    "assets/environments/college_main_hall.jpg"

image bg_high_street:
    "assets/environments/high_street.jpg"

image bg_riverside_park:
    "assets/environments/riverside_park.jpg"

# --- Sprites dos Personagens ---

image protagonist_happy:
    "assets/characters/protagonist_happy.png" with dissolve

image protagonist_sad:
    "assets/characters/protagonist_sad.png" with dissolve

image protagonist_thinking:
    "assets/characters/protagonist_thinking.png" with dissolve

image mother_default:
    "assets/characters/mother_default.png" with dissolve

image olivia_default:
    "assets/characters/olivia_default.png" with dissolve

image ethan_default:
    "assets/characters/ethan_default.png" with dissolve

# --- Interface de Diálogo ---

label start:
    # Menu principal
    text "Pressione qualquer tecla para continuar..."
    menu:
        "Novo Jogo":
            jump new_game
        "Carregar Jogo":
            jump load_game
        "Sair":
            return

# Initial jump
jump start

# --- Cena Inicial ---

label new_game:
    "# Inicialização do jogo"
    play bg_living_room
    show protagonist_happy
    s "Bem-vindo a ENTRE LINHAS."
    s "Sua jornada em Westbridge, Inglaterra, começa agora."
    
    menu:
        "Começar uma nova rotina":
            jump morning_routine
        "Verificar conexões":
            jump check_connections
    
# --- Rotina da Manhã ---

label morning_routine:
    play bg_living_room
    show protagonist_happy
    m "Bom dia. Vamos organizar as caixas do seu quarto hoje."
    
    menu:
        "Concordar e ajudar":
            jump help_mother
            set flag "ajuda_materna_sim"
        "Preferir focar no meu espaço":
            jump focus_space
            set flag "ajuda_materna_nao"
    
label help_mother:
    s "Concordo. Vou ajudar minha mãe."
    m "Obrigado. Isso significa muito."
    jump morning_continue

label focus_space:
    s "Prefiro focar no meu espaço por enquanto."
    m "Entendo. Talvez mais tarde."
    jump morning_continue

label morning_continue:
    s "A manhã segue seu curso."
    
    menu:
        "Ir para a escola":
            jump go_school
        "Permanecer em casa":
            jump stay_home

# --- Escola ---

label go_school:
    play bg_college_main_hall
    s "Chegando na Westbridge Sixth Form College."
    
    menu:
        "Ir para a sala de aula":
            jump class_routine
        "Encontrar Olivia":
            jump find_olivia

label find_olivia:
    s "Procurando por Olivia..."
    o "Hey! Onde você esteve?"
    
    menu:
        "Explicar rapidamente":
            jump quick_explanation
        "Dar mais detalhes":
            jump detailed_explanation

label quick_explanation:
    s "Apenas passeando pela cidade."
    o "Legal. Aula começa em breve."
    jump school_continue

label detailed_explanation:
    s "Tive alguns assuntos pendentes antes da aula."
    o "Entendido. Vamos juntos então."
    jump school_continue

label school_continue:
    s "O dia escolar continua."
    
    menu:
        "Voltar para o living room":
            jump return_home
        "Explorar o campus":
            explore_campus

# --- Eventos e Consequências ---

label explore_campus:
    s "Explorando o campus da Westbridge Sixth Form."
    "# Eventos fora da presença do protagonista são registrados"
    e "Um evento interessante ocorreu no campus hoje."
    "# O sistema registra esse evento para consequências futuras"
    
    "# Demonstração de consequência baseada em escolha anterior"
    if has_flag("ajuda_materna_sim"):
        s "Sua mãe comentou que apreciou sua ajuda ontem."
        m "Isso mesmo! Obrigado novamente."
    
    menu:
        "Continuar explorando":
            jump more_exploration
        "Retornar para casa":
            jump return_home

label more_exploration:
    s "Mais exploração do campus."
    jump return_home

label return_home:
    "# Sistema de salvamento"
    return

# --- Sistema de Save/Load ---

label load_game:
    "# Tenta carregar o save mais recente"
    if renpy.game.saving.loading.save_available():
        renpy.show_load_screen()
    else:
        s "Não há saves disponíveis."
        jump start

# --- Final ---

label end_game:
    text "Obrigado por jogar ENTRE LINHAS."
    return