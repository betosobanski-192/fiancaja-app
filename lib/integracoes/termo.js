import 'server-only';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const brl = (n) => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// Remove caracteres fora do WinAnsi (fonte padrão do PDF).
const limpar = (s) =>
  String(s ?? '')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E\u00A0-\u00FF—–•]/g, '');

export async function gerarTermoPdf(p) {
  const doc = await PDFDocument.create();
  const fonte = await doc.embedFont(StandardFonts.Helvetica);
  const negrito = await doc.embedFont(StandardFonts.HelveticaBold);
  let pagina = doc.addPage([595, 842]);
  const M = 56;
  let y = 842 - M;
  const largura = 595 - 2 * M;

  const linha = (texto, { f = fonte, t = 10.5, cor = rgb(0.1, 0.12, 0.2), espaco = 4 } = {}) => {
    const palavras = limpar(texto).split(' ');
    let atual = '';
    const linhas = [];
    for (const w of palavras) {
      const teste = atual ? `${atual} ${w}` : w;
      if (f.widthOfTextAtSize(teste, t) > largura) {
        linhas.push(atual);
        atual = w;
      } else atual = teste;
    }
    if (atual) linhas.push(atual);
    for (const l of linhas) {
      if (y < M + t) {
        pagina = doc.addPage([595, 842]);
        y = 842 - M;
      }
      pagina.drawText(l, { x: M, y, size: t, font: f, color: cor });
      y -= t + espaco;
    }
    y -= espaco;
  };

  linha('TERMO DE ADESÃO À GARANTIA LOCATÍCIA FIANÇAJÁ', { f: negrito, t: 14 });
  linha(`Proposta ${p.codigo}`, { t: 10, cor: rgb(0.35, 0.4, 0.5) });
  y -= 6;
  linha('1. PARTES E LOCAÇÃO', { f: negrito, t: 11 });
  linha(`GARANTIDO (inquilino): ${p.nome}, ${p.tipo_pessoa === 'PJ' ? 'CNPJ' : 'CPF'} ${p.doc}.`);
  linha(`IMÓVEL: ${p.endereco || '-'}${p.cidade ? `, ${p.cidade}` : ''}. Finalidade: ${p.finalidade}. Prazo da locação: ${p.prazo_meses} meses.`);
  linha(`IMOBILIÁRIA ADMINISTRADORA: ${p.imobiliaria} (CNPJ ${p.imobiliaria_cnpj}).${p.proprietario ? ` PROPRIETÁRIO: ${p.proprietario}.` : ''}`);
  linha(`VALOR LOCATÍCIO MENSAL (aluguel, condomínio e IPTU): ${brl(p.valor_total)}.`);
  linha('2. OBJETO', { f: negrito, t: 11 });
  linha(
    `A FiançaJá presta garantia ao contrato de locação acima, assegurando ao locador o pagamento dos valores devidos pelo GARANTIDO em caso de inadimplência, até o limite de ${p.cobertura_multiplo} vezes o valor do aluguel, nos termos e condições gerais da FiançaJá.`
  );
  linha('3. TAXAS', { f: negrito, t: 11 });
  linha(
    `O GARANTIDO pagará à FiançaJá a taxa mensal de ${brl(p.taxa_mensal)}${Number(p.taxa_adesao) > 0 ? ` e a taxa de adesão única de ${brl(p.taxa_adesao)}` : ''}, por boleto, PIX ou cartão de crédito. O atraso no pagamento da taxa poderá suspender a garantia até a regularização.`
  );
  linha('4. INADIMPLÊNCIA E SUB-ROGAÇÃO', { f: negrito, t: 11 });
  linha(
    'Ocorrendo inadimplência comunicada pela imobiliária, a FiançaJá poderá pagar ao locador os valores cobertos e ficará sub-rogada nos direitos do locador, podendo cobrar do GARANTIDO os valores pagos, acrescidos dos encargos legais e contratuais.'
  );
  linha('5. VIGÊNCIA E ENCERRAMENTO', { f: negrito, t: 11 });
  linha(
    'A garantia vigora a partir da confirmação do pagamento da primeira taxa e acompanha o contrato de locação, encerrando-se com a entrega das chaves formalizada pela imobiliária ou com a substituição por outra garantia aceita pelo locador.'
  );
  linha('6. DADOS PESSOAIS (LGPD)', { f: negrito, t: 11 });
  linha(
    'O GARANTIDO autoriza o tratamento de seus dados pessoais e documentos, inclusive consulta a bureaus de crédito, exclusivamente para análise, contratação, cobrança e gestão desta garantia, nos termos da Lei 13.709/2018.'
  );
  linha('7. FORO', { f: negrito, t: 11 });
  linha('Fica eleito o foro da comarca de Maringá/PR para dirimir quaisquer questões oriundas deste termo.');
  y -= 10;
  linha(`Aceite eletrônico registrado na plataforma FiançaJá em ${p.aceite_em ? new Date(p.aceite_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '-'}.`, { t: 9.5, cor: rgb(0.35, 0.4, 0.5) });
  linha('Este termo é assinado eletronicamente, com validade jurídica nos termos da MP 2.200-2/2001 e da Lei 14.063/2020.', { t: 9.5, cor: rgb(0.35, 0.4, 0.5) });

  const bytes = await doc.save();
  return Buffer.from(bytes).toString('base64');
}
