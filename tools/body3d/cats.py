import re
RULES=[
("none",r"tendon|ligament|retinaculum|membrane|cartilage|arytenoid|cricothyroid|pterygoid|rectus_capitis|longus_c|intertransvers|interspinal|rotatores|levatores|intercostal|diaphragm|coccygeus|levator_ani|puborectalis|pubococcygeus|iliococcygeus|anal_sphincter|obturator|gemellus|quadratus_femoris|transversus|veli_palatini|calcaneal"),
("face",r"frontalis|temporalis|masseter|orbicularis|zygomatic|nasalis|procerus|corrugator|levator_labii|levator_palpebrae|depressor|mentalis|risorius|digastric|mylohyoid|geniohyoid|stylohyoid|(superior|inferior|lateral|medial)_rectus|(left|right)_superior_oblique$|(left|right)_inferior_oblique$"),
("hands",r"_hand|pollicis_brevis|opponens_pollicis|adductor_pollicis|lumbricals_hand|interossei_hand"),
("feet",r"_foot|hallucis_brevis|adductor_hallucis|abductor_hallucis|flexor_digitorum_brevis|extensor_hallucis_brevis|flexor_accessorius|plantar"),
("neck",r"sternocleidomastoid|platysma|omohyoid|sternohyoid|sternothyroid|thyrohyoid|scalenus|splenius|semispinalis_c|longissimus_c|iliocostalis_cervicis|multifidus_cervicis|spinalis_cervicis"),
("front delts",r"clavicular_part_(of_)?(left_|right_)?deltoid"),
("side delts",r"acromial_part"),
("rear delts",r"spinal_part_(of_)?(left_|right_)?deltoid"),
("traps",r"trapezius|levator_scapulae"),
("chest",r"pectoralis|subclavius"),
("biceps",r"biceps_brachii|brachialis|coracobrachialis"),
("triceps",r"triceps|anconeus"),
("calves",r"gastrocnemius|soleus|plantaris|tibialis|fibularis|extensor_digitorum_longus|extensor_hallucis_longus|flexor_digitorum_longus|flexor_hallucis_longus|popliteus"),
("forearms",r"brachioradialis|carpi|digitorum|digiti_minimi|indicis|pollicis|palmaris|pronator|supinator"),
("lats",r"latissimus"),
("upper back",r"rhomboid|infraspinatus|supraspinatus|teres|serratus_posterior_superior|subscapularis"),
("lower back",r"iliocostalis|longissimus|spinalis|multifidus|quadratus_lumborum|thoracolumbar|serratus_posterior_inferior|semispinalis_thoracis"),
("abs",r"rectus_abdominis"),
("obliques",r"external_oblique|internal_oblique|serratus_anterior"),
("hip flexors",r"iliacus|psoas|tensor_fasciae|sartorius"),
("glutes",r"gluteus|piriformis"),
("quads",r"rectus_femoris|vastus"),
("adductors",r"adductor|gracilis|pectineus"),
("hamstrings",r"biceps_femoris|semimembranosus|semitendinosus"),
("other",r"iliotibial"),
]
def cat(n):
    for c,r in RULES:
        if re.search(r,n):return c
    return "unmapped"
