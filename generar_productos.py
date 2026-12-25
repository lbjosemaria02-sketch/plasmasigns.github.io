from xml.sax.saxutils import escape as e
B='https://plasmasigns.es/'
# El de 70 cm va el último: Google enseña a veces solo el precio del último de cada grupo.
P={90:'74.99',80:'54.99',70:'49.99'}
T={
 'coche':dict(quien='amantes de los coches',cosa='coche',tipo='Regalos para amantes de los coches > Siluetas de coche personalizadas',
   img='imagenes-web/pedido_bmw_e46.jpg',extra='imagenes-web/silueta_bmw_nombre_detalle.webp'),
 'moto':dict(quien='moteros',cosa='moto',tipo='Regalos para moteros > Siluetas de moto personalizadas',
   img='imagenes-web/silueta_moto_en_la_mano.webp',extra='imagenes-web/silueta_moto_trail_pared.webp'),
}
out=['<?xml version="1.0" encoding="UTF-8"?>','<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">','<channel>',
 '<title>Plasma Signs</title>',f'<link>{B}</link>','<description>Siluetas personalizadas de coche y de moto para la pared</description>']
for k,t in T.items():
    for cm,pr in P.items():
        medida=f'Medida: {cm} cm en el lado más largo; en diseños muy altos o cuadrados, {cm} cm de diagonal.'
        desc=(f'Silueta decorativa de tu {t["cosa"]} para colgar en la pared. La diseñamos a mano a partir de una foto y la cortamos con láser en MDF negro mate de 4 mm, para interior. {medida} '
              f'Al hacer el pedido nos mandas la foto de la {t["cosa"]} que quieras y recibes una pieza única. ' if k=='moto' else
              f'Silueta decorativa de tu {t["cosa"]} para colgar en la pared. La diseñamos a mano a partir de una foto y la cortamos con láser en MDF negro mate de 4 mm, para interior. {medida} '
              f'Al hacer el pedido nos mandas la foto del {t["cosa"]} que quieras y recibes una pieza única. ')
        desc+=f'Incluye kit de montaje, un llavero y pegatinas. Un regalo original para hombre o mujer: para tu novio, tu pareja, tu padre, tu hermano o cualquiera de los {t["quien"]} de la familia.' if k=='coche' else f'Incluye kit de montaje, un llavero y pegatinas. Un regalo original para hombre o mujer: para tu novio, tu pareja, tu padre, tu hermano o cualquier motero de la familia.'
        desc=desc.replace('cualquiera de los amantes de los coches de la familia','cualquier amante de los coches')
        f=[('g:id',f'silueta-{k}-{cm}'),('g:title',f'Silueta personalizada de tu {t["cosa"]} para la pared, {cm} cm, regalo para {t["quien"]}'),
           ('g:description',desc),('g:link',f'{B}{k}.html?tamano={cm}'),('g:image_link',B+t['img']),('g:additional_image_link',B+t['extra']),
           ('g:availability','in_stock'),('g:price',f'{pr} EUR'),('g:condition','new'),('g:brand','Plasma Signs'),('g:identifier_exists','no'),
           ('g:item_group_id',f'silueta-{k}'),('g:size',f'{cm} cm'),('g:color','Negro'),('g:material','MDF'),('g:product_type',t['tipo'])]
        out.append('<item>'); out+= [f'  <{a}>{e(b)}</{a}>' for a,b in f]; out.append('</item>')
out+=['</channel>','</rss>']
open('productos.xml','w',encoding='utf8').write('\n'.join(out)+'\n')
