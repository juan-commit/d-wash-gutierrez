// Completar con datos verificados del negocio antes de compartir una demo.
const modernBusiness = {
  name: "D’ WASH Gutierrez",
  countryCode: '505',
  localPhoneLength: 8,
  address: 'Las Colinas, Managua',
  phone: '+50584910849',
  email: 'mailto:antoniofrank568@gmail.com',
  whatsapp: '',
  instagram: '',
  messenger: '',
  facebook: 'https://www.facebook.com/profile.php?id=61567533955100',
  tiktok: '',
  directions: 'https://www.bing.com/maps?cp=12.09237~-86.23449&lvl=16',
  mapEmbed: 'https://maps.google.com/maps?q=12.09237,-86.23449&z=15&output=embed',
};

document.querySelectorAll('[data-contact]').forEach(link => {
  const field = link.dataset.contact;
  const value = modernBusiness[field];
  if (!value) return;
  link.href = field === 'phone' ? 'tel:' + value : value;
  link.hidden = false;
});

const businessAddress = document.getElementById('business-address');
if (businessAddress && modernBusiness.address) {
  businessAddress.textContent = modernBusiness.address;
}

const businessMap = document.getElementById('business-map');
if (businessMap && modernBusiness.mapEmbed) {
  businessMap.src = modernBusiness.mapEmbed;
  businessMap.hidden = false;
}
